// Detección de contratos de Stellar en una página y en sus llamadas al RPC.

import { StrKey, TransactionBuilder, xdr } from "@stellar/stellar-sdk";

import type { Finding } from "./signals.ts";

const CONTRACT_ID = /\bC[A-Z2-7]{55}\b/g;

/** Comisión de inclusión base de la red, en stroops. */
const BASE_FEE = 100;

/** Devuelve los IDs de contrato válidos que aparecen en un texto, sin repetir. */
export function findContractIds(text: string): string[] {
  const found = new Set<string>();
  for (const match of text.matchAll(CONTRACT_ID)) {
    if (StrKey.isValidContract(match[0])) found.add(match[0]);
  }
  return [...found];
}

/** Los datos de la red que usa una llamada a un contrato. */
export interface ActionFootprint {
  /** Función del contrato que se llama. */
  readonly action: string;
  readonly contractId: string;
  /** Claves de la huella, en XDR base64. */
  readonly keys: readonly string[];
}

export interface RpcObservation {
  readonly contractIds: readonly string[];
  /** Avisos sobre la transacción, si la llamada envía una. */
  readonly findings: readonly Finding[];
  /** Huella de cada llamada a un contrato que se pudo leer. */
  readonly footprints: readonly ActionFootprint[];
}

interface RpcCall {
  readonly id?: unknown;
  readonly method?: unknown;
  readonly params?: unknown;
}

interface RpcReply {
  readonly id?: unknown;
  readonly result?: { readonly transactionData?: unknown; readonly restorePreamble?: unknown };
}

interface Footprint {
  readonly readOnly: readonly xdr.LedgerKey[];
  readonly readWrite: readonly xdr.LedgerKey[];
}

/** Lista de datos archivados que la simulación deja en la transacción (Protocolo 23). */
const ARCHIVED = /"archived_soroban_entries":\[\s*\d/;

/** Máximo de transacciones que se leen de una misma llamada al RPC. */
const MAX_CALLS = 8;

const EMPTY: RpcObservation = { contractIds: [], findings: [], footprints: [] };

function transactionOf(call: RpcCall): string | undefined {
  if (call.method !== "sendTransaction" && call.method !== "simulateTransaction") return undefined;
  const params = call.params as { transaction?: unknown } | undefined;
  return typeof params?.transaction === "string" ? params.transaction : undefined;
}

function parseJson(text: string | undefined): unknown {
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** Busca la huella dentro de un valor XDR, esté donde esté. */
function findFootprint(value: unknown, depth = 0): Footprint | undefined {
  if (!value || typeof value !== "object" || depth > 8) return undefined;
  const candidate = value as Partial<Footprint>;
  if (Array.isArray(candidate.readOnly) && Array.isArray(candidate.readWrite)) return candidate as Footprint;
  for (const child of Object.values(value)) {
    const found = findFootprint(child, depth + 1);
    if (found) return found;
  }
  return undefined;
}

function keysOf(footprint: Footprint | undefined): string[] {
  if (!footprint) return [];
  return [...footprint.readOnly, ...footprint.readWrite].map((key) => key.toXDR("base64"));
}

/**
 * Analiza una llamada JSON-RPC al RPC de Stellar y, si se tiene, su respuesta.
 * Extrae los contratos que menciona y la huella de cada transacción, y revisa
 * la comisión de las que se envían.
 */
export function inspectRpcBody(body: string, response?: string): RpcObservation {
  const parsed = parseJson(body);
  if (!parsed || typeof parsed !== "object") return EMPTY;
  const calls = (Array.isArray(parsed) ? parsed : [parsed]) as RpcCall[];
  const parsedReply = parseJson(response);
  const replies = (Array.isArray(parsedReply) ? parsedReply : parsedReply ? [parsedReply] : []) as RpcReply[];

  const contractIds = new Set(findContractIds(body));
  const findings: Finding[] = [];
  const footprints: ActionFootprint[] = [];

  for (const call of calls.slice(0, MAX_CALLS)) {
    const envelope = call && typeof call === "object" ? transactionOf(call) : undefined;
    if (!envelope) continue;
    try {
      // La red no cambia los datos que se leen acá, así que sirve cualquier passphrase.
      const tx = TransactionBuilder.fromXDR(envelope, "");
      const json = JSON.stringify(tx.toEnvelope());
      for (const id of findContractIds(json)) contractIds.add(id);

      const invoke = /"invoke_contract":\{"contract_address":"(C[A-Z2-7]{55})","function_name":"([^"]+)"/.exec(json);
      const reply = replies.find((item) => item?.id === call.id)?.result;
      let keys = keysOf(findFootprint(tx.toEnvelope()));
      let archived = ARCHIVED.test(json);
      if (typeof reply?.transactionData === "string") {
        const data = xdr.SorobanTransactionData.fromXDR(reply.transactionData, "base64");
        keys = keysOf(findFootprint(data));
        archived = ARCHIVED.test(JSON.stringify(data));
      }
      if (invoke?.[1] && invoke[2] && keys.length) {
        footprints.push({ contractId: invoke[1], action: invoke[2], keys });
        const keysJson = JSON.stringify(keys.map((key) => xdr.LedgerKey.fromXDR(key, "base64")));
        for (const id of findContractIds(keysJson)) contractIds.add(id);
      }
      if (invoke?.[2] && reply?.restorePreamble) {
        findings.push({
          signal: `T-AR-01:${invoke[1]}:${invoke[2]}`,
          outcome: "against",
          severity: "danger",
          title: `\`${invoke[2]}\` necesita una restauración aparte`,
          detail: "La simulación pide restaurar datos archivados con otra transacción antes de ejecutar esta.",
        });
      } else if (invoke?.[2] && archived) {
        findings.push({
          signal: `T-AR-01:${invoke[1]}:${invoke[2]}`,
          outcome: "against",
          severity: "warning",
          title: `\`${invoke[2]}\` usa datos archivados`,
          detail: "La simulación marcó datos archivados. La transacción los restaura sola y paga ese costo extra.",
        });
      }

      if (call.method === "sendTransaction") {
        const resourceFee = Number(/"resource_fee":"?(\d+)/.exec(json)?.[1] ?? 0);
        const inclusionFee = Number(tx.fee) - resourceFee;
        // La comisión base se cobra por operación; un fee-bump cuenta como una más.
        const inner = "innerTransaction" in tx ? tx.innerTransaction : tx;
        const minimum = BASE_FEE * (inner.operations.length + (inner === tx ? 0 : 1));
        if (inclusionFee <= minimum) {
          findings.push({
            signal: "T-FE-01",
            outcome: "against",
            severity: "warning",
            title: "Transacción enviada con la comisión base",
            detail: `Comisión de inclusión: ${inclusionFee} stroops. Con la red cargada puede tardar o vencer. Conviene subirla o calcularla según la demanda.`,
          });
        }
      }
    } catch {
      // No es una transacción que se pueda leer: se ignora.
    }
  }
  return { contractIds: [...contractIds], findings, footprints };
}
