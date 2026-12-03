// Lee los datos de un contrato en la red y arma su informe.
//
// Fuentes: el RPC de Stellar (instancia, TTL e interfaz) y la API pública de
// stellar.expert (fecha de despliegue, uso y verificación del build).

import { Contract, StrKey, contract, rpc, xdr } from "@stellar/stellar-sdk";

import { ASSET_CONTRACT_ERRORS, type ErrorCase } from "./errors.ts";
import { LEDGERS_PER_DAY, scoreContract, type ContractFacts, type Finding } from "./signals.ts";

export type Network = "testnet" | "mainnet";

export const NETWORKS: Readonly<Record<Network, { readonly label: string; readonly rpcUrl: string }>> = {
  testnet: { label: "Testnet", rpcUrl: "https://soroban-testnet.stellar.org" },
  mainnet: { label: "Mainnet", rpcUrl: "https://mainnet.sorobanrpc.com" },
};

const EXPLORER_API = "https://api.stellar.expert/explorer";

export interface ContractReport {
  readonly contractId: string;
  /** Red en la que existe, o `undefined` si no se encontró en ninguna. */
  readonly network?: Network;
  /** Índice en puntos básicos. Falta si el contrato no existe. */
  readonly bps?: number;
  readonly findings: readonly Finding[];
  readonly explorerUrl?: string;
  /** Errores que declara el contrato. Falta si no se pudo leer su interfaz. */
  readonly errorCases?: readonly ErrorCase[];
}

interface InstanceJson {
  readonly contract_data?: {
    readonly val?: {
      readonly contract_instance?: {
        readonly executable?: unknown;
        readonly storage?: ReadonlyArray<{ readonly key?: unknown; readonly val?: { readonly address?: string } }>;
      };
    };
  };
}

interface ExplorerContract {
  readonly created?: number;
  readonly invocations?: number;
  readonly errors?: number;
  readonly validation?: { readonly status?: string };
}

interface Instance {
  readonly ttlDays?: number;
  readonly ttlLimitedBy: "instance" | "code";
  readonly builtIn: boolean;
  readonly admin?: string;
}

/** Hasta qué ledger vive el código del contrato, que se guarda aparte de la instancia. */
async function readCodeLiveUntil(server: rpc.Server, wasmHash: string): Promise<number | undefined> {
  try {
    // Clave de tipo CONTRACT_CODE (7) seguida del hash del programa.
    const bytes = [0, 0, 0, 7, ...(wasmHash.match(/../g) ?? []).map((pair) => parseInt(pair, 16))];
    const key = xdr.LedgerKey.fromXDR(btoa(String.fromCharCode(...bytes)), "base64");
    return (await server.getLedgerEntries(key)).entries[0]?.liveUntilLedgerSeq;
  } catch {
    return undefined;
  }
}

async function readInstance(server: rpc.Server, contractId: string): Promise<Instance | undefined> {
  const response = await server.getLedgerEntries(new Contract(contractId).getFootprint());
  const entry = response.entries[0];
  if (!entry) return undefined;

  const json = JSON.parse(JSON.stringify(entry.val)) as InstanceJson;
  const instance = json.contract_data?.val?.contract_instance;
  const executable = instance?.executable;
  const builtIn = !(executable && typeof executable === "object" && "wasm" in executable);
  const admin = instance?.storage?.find((item) => /"admin"/i.test(JSON.stringify(item.key)))?.val?.address;

  const instanceUntil = entry.liveUntilLedgerSeq;
  const wasmHash = (executable as { wasm?: unknown } | undefined)?.wasm;
  const codeUntil = typeof wasmHash === "string" ? await readCodeLiveUntil(server, wasmHash) : undefined;
  const liveUntil = instanceUntil === undefined ? undefined : Math.min(instanceUntil, codeUntil ?? instanceUntil);
  return {
    ttlDays: liveUntil === undefined ? undefined : Math.max(0, liveUntil - response.latestLedger) / LEDGERS_PER_DAY,
    ttlLimitedBy: liveUntil !== undefined && liveUntil !== instanceUntil ? "code" : "instance",
    builtIn,
    admin,
  };
}

interface Interface {
  readonly functions: string[];
  readonly errorCases: ErrorCase[];
}

async function readInterface(server: rpc.Server, contractId: string): Promise<Interface | undefined> {
  try {
    const wasm = await server.getContractWasmByContractId(contractId);
    const spec = await contract.Spec.fromWasm(wasm);
    return {
      functions: spec.funcs().map((func) => String(func.name)),
      errorCases: spec
        .errorCases()
        .map((item) => ({ value: Number(item.value), name: String(item.name), doc: String(item.doc ?? "") })),
    };
  } catch {
    return undefined;
  }
}

async function readExplorer(api: string, network: Network, contractId: string): Promise<ExplorerContract | undefined> {
  try {
    const response = await fetch(`${api}/${network === "mainnet" ? "public" : "testnet"}/contract/${contractId}`);
    return response.ok ? ((await response.json()) as ExplorerContract) : undefined;
  } catch {
    return undefined;
  }
}

async function analyzeOn(network: Network, contractId: string, explorerApi: string): Promise<ContractReport | undefined> {
  const server = new rpc.Server(NETWORKS[network].rpcUrl);
  const instance = await readInstance(server, contractId);
  if (!instance) return undefined;

  const [declared, explorer] = await Promise.all([
    instance.builtIn ? Promise.resolve(undefined) : readInterface(server, contractId),
    readExplorer(explorerApi, network, contractId),
  ]);

  const facts: ContractFacts = {
    ttlDays: instance.ttlDays,
    ttlLimitedBy: instance.ttlLimitedBy,
    builtIn: instance.builtIn,
    admin: instance.admin,
    functions: declared?.functions,
    buildVerified: explorer ? explorer.validation?.status === "verified" : undefined,
    invocations: explorer?.invocations,
    errors: explorer?.errors,
    ageDays: explorer?.created ? (Date.now() / 1000 - explorer.created) / 86_400 : undefined,
  };
  const score = scoreContract(facts);
  const findings: Finding[] = [...score.findings];
  if (network === "testnet") {
    findings.push({
      signal: "C-RE-01",
      outcome: "absent",
      severity: "info",
      title: "Contrato de Testnet",
      detail: "Testnet se reinicia cada tanto: después de un reinicio hay que volver a desplegar.",
    });
  }
  return {
    contractId,
    network,
    bps: score.bps,
    findings,
    explorerUrl: `https://stellar.expert/explorer/${network === "mainnet" ? "public" : "testnet"}/contract/${contractId}`,
    // Los contratos de activos son parte de la red: sus errores salen de una tabla fija.
    errorCases: instance.builtIn ? ASSET_CONTRACT_ERRORS : declared?.errorCases,
  };
}

/**
 * Busca el contrato en Testnet y en Mainnet y devuelve su informe.
 * `explorerApi` permite pasar por un intermediario cuando la página no puede
 * consultar el explorador de forma directa.
 */
export async function analyzeContract(contractId: string, explorerApi = EXPLORER_API): Promise<ContractReport> {
  if (!StrKey.isValidContract(contractId)) {
    return {
      contractId,
      findings: [
        {
          signal: "C-EX-01",
          outcome: "against",
          severity: "danger",
          title: "ID de contrato inválido",
          detail: "No es un ID de contrato de Stellar. Revisá que esté bien copiado.",
        },
      ],
    };
  }
  const errors: string[] = [];
  for (const network of ["testnet", "mainnet"] as const) {
    try {
      const report = await analyzeOn(network, contractId, explorerApi);
      if (report) return report;
    } catch (error) {
      errors.push(`${NETWORKS[network].label}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return {
    contractId,
    findings: [
      errors.length
        ? {
            signal: "C-EX-01",
            outcome: "absent",
            severity: "info",
            title: "No se pudo consultar la red",
            detail: errors.join(" · "),
          }
        : {
            signal: "C-EX-01",
            outcome: "against",
            severity: "danger",
            title: "El contrato no existe",
            detail: "No está en Testnet ni en Mainnet. Puede estar archivado, mal copiado o ser de otra red.",
          },
    ],
  };
}
