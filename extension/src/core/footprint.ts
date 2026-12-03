// Margen de una acción de la dApp antes de que se archiven sus datos.
//
// Cada transacción declara su huella: los datos de la red que lee y escribe.
// El margen de la acción es el menor de los TTL de esos datos. Desde el
// Protocolo 23 un dato archivado no rompe la llamada: la red lo restaura
// dentro de la misma transacción si se armó con una simulación, y quien
// llama paga la restauración. Sin simulación, la transacción falla.

import { rpc, xdr } from "@stellar/stellar-sdk";

import { NETWORKS, type Network } from "./analyze.ts";
import { inspectRpcBody, type ActionFootprint, type RpcObservation } from "./detect.ts";
import { inspectFailures, resolveFailures, type ErrorCase, type Failure } from "./errors.ts";
import { LEDGERS_PER_DAY, TTL_GOOD_DAYS, TTL_LOW_DAYS, days, type Finding } from "./signals.ts";

/** Máximo de datos que se consultan por acción. */
const MAX_KEYS = 100;

/** Máximo de acciones que se consultan por llamada al RPC. */
const MAX_FOOTPRINTS = 4;

interface KeyJson {
  readonly contract_data?: { readonly contract?: string; readonly key?: unknown; readonly durability?: string };
  readonly contract_code?: { readonly hash?: string };
}

export interface EntryLife {
  /** Descripción legible del dato. */
  readonly label: string;
  readonly days: number;
}

export interface FootprintLives {
  readonly entries: readonly EntryLife[];
  /** Datos no temporales de la huella que la red no devolvió o que no se llegaron a consultar. */
  readonly unknown: number;
}

const short = (id: string): string => `${id.slice(0, 4)}…${id.slice(-4)}`;

/** Nombre legible de una clave de la huella. Los datos temporales devuelven `undefined`. */
export function describeKey(json: KeyJson): string | undefined {
  if (json.contract_code?.hash) return `el código \`${json.contract_code.hash.slice(0, 8)}…\``;
  const data = json.contract_data;
  if (!data || data.durability === "temporary") return undefined;
  const contract = short(data.contract ?? "");
  if (data.key === "ledger_key_contract_instance") return `la instancia de \`${contract}\``;
  const name = /"symbol":"([^"]+)"/.exec(JSON.stringify(data.key))?.[1];
  return name ? `el dato \`${name}\` de \`${contract}\`` : `un dato de \`${contract}\``;
}

/** Arma el aviso de una acción a partir del margen de cada dato de su huella. */
export function lifeFinding(footprint: ActionFootprint, lives: FootprintLives): Finding | undefined {
  const first = [...lives.entries].sort((a, b) => a.days - b.days)[0];
  if (!first) return undefined;
  const signal = `T-TT-01:${footprint.contractId}:${footprint.action}`;
  const count = lives.entries.length === 1 ? "1 dato" : `${lives.entries.length} datos`;
  const unknown = lives.unknown
    ? ` No se pudo leer el TTL de ${lives.unknown === 1 ? "1 dato más" : `${lives.unknown} datos más`}: pueden ser nuevos o estar archivados.`
    : "";
  const base = `Se leyó el TTL de ${count}. El primero en vencer es ${first.label}.${unknown}`;
  if (first.days >= TTL_GOOD_DAYS) {
    return {
      signal,
      outcome: lives.unknown ? "absent" : "favor",
      severity: lives.unknown ? "info" : "ok",
      title: `\`${footprint.action}\`: ${days(first.days)} de margen`,
      detail: base,
    };
  }
  return {
    signal,
    outcome: "against",
    severity: first.days < TTL_LOW_DAYS ? "warning" : "info",
    title: `\`${footprint.action}\`: sus datos se archivan en ${days(first.days)}`,
    detail: `${base} Cuando se archive, la llamada que lo use paga la restauración, y una transacción armada sin simular falla.`,
  };
}

/** Lee en una red el TTL de los datos no temporales de la huella. */
export async function readLives(rpcUrl: string, keys: readonly string[]): Promise<FootprintLives> {
  const server = new rpc.Server(rpcUrl);
  const ledgerKeys = keys.map((key) => xdr.LedgerKey.fromXDR(key, "base64"));
  const lasting = ledgerKeys.filter((key) => describeKey(JSON.parse(JSON.stringify(key)) as KeyJson) !== undefined);
  const asked = lasting.slice(0, MAX_KEYS);
  if (!asked.length) return { entries: [], unknown: 0 };

  const response = await server.getLedgerEntries(...asked);
  const entries: EntryLife[] = [];
  for (const entry of response.entries) {
    const label = describeKey(JSON.parse(JSON.stringify(entry.key)) as KeyJson);
    if (!label || entry.liveUntilLedgerSeq === undefined) continue;
    entries.push({ label, days: Math.max(0, entry.liveUntilLedgerSeq - response.latestLedger) / LEDGERS_PER_DAY });
  }
  return { entries, unknown: lasting.length - entries.length };
}

/** Consulta la red del contrato y devuelve el aviso de margen de una acción. */
export async function checkFootprint(footprint: ActionFootprint, network: Network): Promise<Finding | undefined> {
  try {
    return lifeFinding(footprint, await readLives(NETWORKS[network].rpcUrl, footprint.keys));
  } catch {
    return undefined;
  }
}

/** Lo que se sabe de una llamada al RPC después de consultar la red. */
export interface Observation extends RpcObservation {
  /** Fallas de la llamada, ya traducidas. */
  readonly failures: readonly Failure[];
}

/** Lo que hace falta saber de un contrato para leer una llamada. */
export interface ContractLookup {
  /** Red en la que está el contrato: la huella se consulta solo ahí. */
  networkOf(contractId: string): Promise<Network | undefined>;
  /** Errores que declara el contrato, para ponerle nombre a sus fallas. */
  errorCasesOf(contractId: string): Promise<readonly ErrorCase[] | undefined>;
}

/**
 * Analiza una llamada al RPC: le suma el margen de las acciones que contiene
 * y traduce sus fallas.
 */
export async function observeRpc(body: string, response: string | undefined, lookup: ContractLookup): Promise<Observation> {
  const observation = inspectRpcBody(body, response);
  const [lives, failures] = await Promise.all([
    Promise.all(
      observation.footprints.slice(0, MAX_FOOTPRINTS).map(async (footprint) => {
        const network = await lookup.networkOf(footprint.contractId).catch(() => undefined);
        return network ? checkFootprint(footprint, network) : undefined;
      }),
    ),
    resolveFailures(inspectFailures(body, response), (id) => lookup.errorCasesOf(id)),
  ]);
  const contractIds = new Set(observation.contractIds);
  for (const failure of failures) if (failure.contractId) contractIds.add(failure.contractId);
  return {
    ...observation,
    contractIds: [...contractIds],
    findings: [...observation.findings, ...lives.filter((finding) => finding !== undefined)],
    failures,
  };
}
