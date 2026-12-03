// Traduce las fallas de las llamadas al RPC de Stellar a algo que se pueda leer.
//
// Tres momentos en los que una llamada puede fallar:
//   - al simular (`simulateTransaction` devuelve `error`),
//   - al enviar (`sendTransaction` devuelve el estado `ERROR`),
//   - al ejecutarse (`getTransaction` devuelve el estado `FAILED`).
//
// Este archivo no consulta la red. Los nombres de los errores propios de un
// contrato llegan desde afuera, leídos de su interfaz.

import { TransactionBuilder, xdr } from "@stellar/stellar-sdk";

export type FailureMethod = "simulate" | "send" | "execute";

/** Un error que el contrato declara en su interfaz. */
export interface ErrorCase {
  readonly value: number;
  readonly name: string;
  /** Descripción que escribió el autor del contrato. Puede estar vacía. */
  readonly doc: string;
}

/** Error del entorno o de un contrato, tal como lo informa la red. */
export interface HostError {
  /** Tipo, por ejemplo `Contract`, `Auth` o `Storage`. */
  readonly type: string;
  /** Número si es un error propio del contrato; nombre si es del entorno. */
  readonly code: number | string;
  /** Contrato que lo emitió, si los eventos de diagnóstico lo dicen. */
  readonly contractId?: string;
  /** Mensaje que agrega el entorno, en inglés. */
  readonly message?: string;
}

/** Una falla leída de la respuesta, todavía sin traducir. */
export interface RawFailure {
  readonly method: FailureMethod;
  /** Contrato y función que llamó la página. */
  readonly calledContractId?: string;
  readonly action?: string;
  readonly error?: HostError;
  /** Código del resultado de la transacción, por ejemplo `tx_bad_seq`. */
  readonly txCode?: string;
  /** Código del resultado de la llamada al contrato, por ejemplo `trapped`. */
  readonly opCode?: string;
  /** Lo que devolvió la red, sin tocar. */
  readonly raw: string;
}

/** Una falla lista para mostrar. */
export interface Failure {
  /** Igual para dos fallas iguales: sirve para agruparlas. */
  readonly id: string;
  readonly method: FailureMethod;
  /** Contrato que emitió el error, o el que llamó la página si no se sabe. */
  readonly contractId?: string;
  readonly action?: string;
  /** Código original, por ejemplo `Contract #3` o `txBAD_SEQ`. */
  readonly code: string;
  /** Qué pasó, en una línea. */
  readonly title: string;
  readonly explanation?: string;
  /** Paso sugerido. Solo cuando la causa es conocida. */
  readonly fix?: string;
  readonly hostMessage?: string;
  readonly raw: string;
}

interface Translation {
  readonly title: string;
  readonly fix?: string;
}

/** Errores del entorno, por tipo y código. */
const HOST_ERRORS: Readonly<Record<string, Translation>> = {
  "Auth,InvalidAction": {
    title: "Falta la autorización de una dirección que el contrato exige",
    fix: "Revisá qué dirección pide `require_auth` y que esa cuenta firme la autorización.",
  },
  "Storage,MissingValue": {
    title: "La llamada buscó un dato o un contrato que no existe en esta red",
    fix: "Revisá el ID del contrato y la red, y que el dato esté creado antes de leerlo.",
  },
  "Storage,ExceededLimit": {
    title: "La llamada tocó datos que la transacción no declaró",
    fix: "Volvé a simular y armá la transacción con la huella que devuelve la simulación.",
  },
  "Budget,ExceededLimit": {
    title: "La llamada supera el límite de cómputo o de memoria de la red",
    fix: "Reducí el trabajo por llamada o dividila en varias.",
  },
  "WasmVm,InvalidAction": {
    title: "El contrato se detuvo sin devolver un error con nombre",
    fix: "Suele ser un `panic`, un `unwrap` o un argumento de otro tipo. Compará los argumentos con la interfaz del contrato.",
  },
  "WasmVm,MissingValue": {
    title: "La función llamada no existe en el contrato",
    fix: "Revisá el nombre de la función contra la interfaz del contrato.",
  },
  "Value,InvalidInput": {
    title: "Un argumento tiene un tipo o un formato que el contrato no acepta",
    fix: "Compará los argumentos con la interfaz del contrato.",
  },
};

/** Resultados con los que la red rechaza o da por fallida una transacción. */
const TX_ERRORS: Readonly<Record<string, Translation>> = {
  tx_bad_seq: {
    title: "El número de secuencia no coincide con el de la cuenta",
    fix: "Volvé a leer la cuenta justo antes de armar la transacción.",
  },
  tx_insufficient_fee: { title: "La comisión no alcanza", fix: "Subí la comisión de inclusión." },
  tx_too_late: {
    title: "La transacción venció antes de entrar",
    fix: "Armala de nuevo con más tiempo de validez y enviala enseguida.",
  },
  tx_too_early: { title: "La transacción todavía no es válida", fix: "Revisá el límite de tiempo inicial." },
  tx_bad_auth: {
    title: "Falta una firma o se firmó para otra red",
    fix: "Revisá que la wallet y la dApp usen la misma red y que firme la cuenta de origen.",
  },
  tx_no_account: {
    title: "La cuenta de origen no existe en esta red",
    fix: "Creala y fondeala en esta red, o revisá a qué red apunta la dApp.",
  },
  tx_insufficient_balance: {
    title: "La cuenta no tiene saldo para pagar la comisión",
    fix: "Fondeá la cuenta de origen.",
  },
  tx_soroban_invalid: {
    title: "Los datos de recursos de la transacción no son válidos",
    fix: "Simulá la transacción y enviá la que devuelve la simulación.",
  },
  tx_malformed: { title: "La transacción está mal armada", fix: "Una llamada a un contrato va sola en su transacción." },
};

/** Resultados de una llamada a un contrato que entró a la red y falló. */
const OP_ERRORS: Readonly<Record<string, Translation>> = {
  trapped: { title: "El contrato falló al ejecutarse" },
  malformed: { title: "La llamada al contrato está mal armada" },
  resource_limit_exceeded: {
    title: "La llamada usó más recursos que los declarados",
    fix: "Volvé a simular justo antes de enviar y usá los recursos que devuelve.",
  },
  entry_archived: {
    title: "La llamada usa datos archivados",
    fix: "Restauralos antes, o armá la transacción con la simulación para que se restauren solos.",
  },
  insufficient_refundable_fee: {
    title: "La comisión de recursos no alcanza para el alquiler o los eventos",
    fix: "Volvé a simular y usá la comisión de recursos que devuelve.",
  },
};

/**
 * Errores de los contratos de activos de Stellar. Son parte de la red y no
 * publican interfaz. Fuente: `builtin_contracts/contract_error.rs` del entorno.
 */
export const ASSET_CONTRACT_ERRORS: readonly ErrorCase[] = [
  { value: 2, name: "OperationNotSupportedError", doc: "El activo no admite esta operación." },
  { value: 3, name: "AlreadyInitializedError", doc: "El contrato del activo ya estaba inicializado." },
  { value: 4, name: "UnauthorizedError", doc: "Quien llama no tiene permiso para esta operación." },
  { value: 5, name: "AuthenticationError", doc: "La firma no es válida." },
  { value: 6, name: "AccountMissingError", doc: "La cuenta no existe en esta red." },
  { value: 7, name: "AccountIsNotClassic", doc: "La dirección no es una cuenta clásica." },
  { value: 8, name: "NegativeAmountError", doc: "El monto no puede ser negativo." },
  { value: 9, name: "AllowanceError", doc: "El permiso de gasto no alcanza o ya venció." },
  { value: 10, name: "BalanceError", doc: "El saldo no alcanza." },
  { value: 11, name: "BalanceDeauthorizedError", doc: "El emisor desautorizó este saldo." },
  { value: 12, name: "OverflowError", doc: "El monto supera el máximo que se puede guardar." },
  { value: 13, name: "TrustlineMissingError", doc: "La cuenta no tiene una trustline para este activo." },
  { value: 14, name: "InsufficientAccountReserve", doc: "La cuenta quedaría por debajo de su reserva mínima." },
  { value: 15, name: "TooManyAccountSubentries", doc: "La cuenta llegó al máximo de subentradas." },
];

/** Máximo de llamadas que se leen de un mismo pedido al RPC. */
const MAX_CALLS = 8;
/** Máximo de eventos de diagnóstico que se decodifican por respuesta. */
const MAX_EVENTS = 60;
/** Máximo de caracteres del error original que se guardan. */
const MAX_RAW = 4000;
const MAX_MESSAGE = 240;

interface RpcCall {
  readonly id?: unknown;
  readonly method?: unknown;
  readonly params?: { readonly transaction?: unknown };
}

interface RpcResult {
  readonly error?: unknown;
  readonly events?: unknown;
  readonly status?: unknown;
  readonly errorResultXdr?: unknown;
  readonly resultXdr?: unknown;
  readonly envelopeXdr?: unknown;
  readonly diagnosticEventsXdr?: unknown;
}

interface RpcReply {
  readonly id?: unknown;
  readonly result?: RpcResult;
}

interface EventJson {
  readonly event?: {
    readonly contract_id?: string | null;
    readonly body?: { readonly v0?: { readonly topics?: readonly unknown[]; readonly data?: unknown } };
  };
}

function parseJson(text: string | undefined): unknown {
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** `wasm_vm` → `WasmVm`. */
const pascal = (value: string): string =>
  value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");

const sameError = (a: HostError, b: HostError): boolean => a.type === b.type && String(a.code) === String(b.code);

/** Lee `Error(Contract, #3)` o `Error(Auth, InvalidAction)` de un texto. */
export function parseErrorText(text: string): HostError | undefined {
  const match = /Error\((\w+), (?:#(\d+)|(\w+))\)/.exec(text);
  if (!match?.[1]) return undefined;
  if (match[2] !== undefined) return { type: match[1], code: Number(match[2]) };
  return match[3] === undefined ? undefined : { type: match[1], code: match[3] };
}

function messageOf(data: unknown): string | undefined {
  const first = (value: unknown): string | undefined => {
    const text = (value as { string?: unknown } | null)?.string;
    return typeof text === "string" ? text : undefined;
  };
  const vec = (data as { vec?: unknown } | null)?.vec;
  const text = first(data) ?? (Array.isArray(vec) ? vec.map(first).find((item) => item !== undefined) : undefined);
  // Este mensaje solo dice que el error subió un nivel: no aporta.
  if (!text || text.startsWith("escalating")) return undefined;
  return text.slice(0, MAX_MESSAGE);
}

/** Errores que aparecen en los eventos de diagnóstico, en el orden en que ocurrieron. */
export function errorsFromEvents(events: unknown): HostError[] {
  if (!Array.isArray(events)) return [];
  const found: HostError[] = [];
  for (const item of events.slice(0, MAX_EVENTS)) {
    if (typeof item !== "string") continue;
    try {
      const json = JSON.parse(JSON.stringify(xdr.DiagnosticEvent.fromXDR(item, "base64"))) as EventJson;
      const body = json.event?.body?.v0;
      const [kind, detail] = body?.topics ?? [];
      if ((kind as { symbol?: unknown } | undefined)?.symbol !== "error") continue;
      const error = (detail as { error?: unknown } | undefined)?.error;
      const [entry] = error && typeof error === "object" ? Object.entries(error) : [];
      if (!entry) continue;
      const [type, code] = entry;
      if (typeof code !== "number" && typeof code !== "string") continue;
      found.push({
        type: pascal(type),
        code: typeof code === "number" ? code : pascal(code),
        contractId: json.event?.contract_id ?? undefined,
        message: messageOf(body?.data),
      });
    } catch {
      // Un evento que no se puede leer no impide leer los demás.
    }
  }
  return found;
}

/**
 * Junta el error final con lo que dicen los eventos. El contrato que se informa
 * es el primero que emitió ese mismo error: el de más adentro en una cadena de llamadas.
 */
function locate(final: HostError | undefined, events: readonly HostError[]): HostError | undefined {
  const target = final ?? events[events.length - 1];
  if (!target) return undefined;
  const same = events.filter((event) => sameError(event, target));
  return {
    type: target.type,
    code: target.code,
    contractId: same.find((event) => event.contractId)?.contractId,
    message: same.find((event) => event.message)?.message,
  };
}

function invocationOf(envelope: unknown): { calledContractId?: string; action?: string } {
  if (typeof envelope !== "string") return {};
  try {
    // La red no cambia los datos que se leen acá, así que sirve cualquier passphrase.
    const json = JSON.stringify(TransactionBuilder.fromXDR(envelope, "").toEnvelope());
    const match = /"invoke_contract":\{"contract_address":"(C[A-Z2-7]{55})","function_name":"([^"]+)"/.exec(json);
    return match ? { calledContractId: match[1], action: match[2] } : {};
  } catch {
    return {};
  }
}

function resultCodes(value: unknown): { txCode?: string; opCode?: string } {
  if (typeof value !== "string") return {};
  try {
    const json = JSON.parse(JSON.stringify(xdr.TransactionResult.fromXDR(value, "base64"))) as { result?: unknown };
    const result = json.result;
    const txCode = typeof result === "string" ? result : result && typeof result === "object" ? Object.keys(result)[0] : undefined;
    const opCode = /"invoke_host_function":"([a-z_]+)"/.exec(JSON.stringify(result))?.[1];
    return { txCode, opCode };
  } catch {
    return {};
  }
}

const clip = (text: string): string => (text.length > MAX_RAW ? `${text.slice(0, MAX_RAW)}…` : text);

/** Lee las fallas de un pedido al RPC y su respuesta. Nunca lanza. */
export function inspectFailures(body: string, response: string | undefined): RawFailure[] {
  const parsedBody = parseJson(body);
  const parsedReply = parseJson(response);
  if (!parsedBody || typeof parsedBody !== "object" || !parsedReply || typeof parsedReply !== "object") return [];
  const calls = (Array.isArray(parsedBody) ? parsedBody : [parsedBody]) as RpcCall[];
  const replies = (Array.isArray(parsedReply) ? parsedReply : [parsedReply]) as RpcReply[];

  const failures: RawFailure[] = [];
  for (const call of calls.slice(0, MAX_CALLS)) {
    if (!call || typeof call !== "object") continue;
    const result = replies.find((reply) => reply && typeof reply === "object" && reply.id === call.id)?.result;
    if (!result || typeof result !== "object") continue;

    if (call.method === "simulateTransaction" && typeof result.error === "string") {
      const error = locate(parseErrorText(result.error), errorsFromEvents(result.events));
      failures.push({ method: "simulate", ...invocationOf(call.params?.transaction), error, raw: clip(result.error) });
    } else if (call.method === "sendTransaction" && result.status === "ERROR") {
      const codes = resultCodes(result.errorResultXdr);
      const error = locate(undefined, errorsFromEvents(result.diagnosticEventsXdr));
      const raw = typeof result.errorResultXdr === "string" ? result.errorResultXdr : "ERROR";
      failures.push({ method: "send", ...invocationOf(call.params?.transaction), ...codes, error, raw: clip(raw) });
    } else if (call.method === "getTransaction" && result.status === "FAILED") {
      const codes = resultCodes(result.resultXdr);
      const error = locate(undefined, errorsFromEvents(result.diagnosticEventsXdr));
      const raw = typeof result.resultXdr === "string" ? result.resultXdr : "FAILED";
      failures.push({ method: "execute", ...invocationOf(result.envelopeXdr), ...codes, error, raw: clip(raw) });
    }
  }
  return failures;
}

/** `tx_bad_seq` → `txBAD_SEQ`, como lo escribe la documentación de Stellar. */
const txName = (code: string): string => `tx${code.replace(/^tx_/, "").toUpperCase()}`;
const opName = (code: string): string => `INVOKE_HOST_FUNCTION_${code.toUpperCase()}`;

const UNKNOWN = "Sin traducción para este código";

/**
 * Traduce una falla. `cases` son los errores que declara el contrato que la
 * emitió; sin ellos, un error propio del contrato queda con su número.
 */
export function describeFailure(raw: RawFailure, cases?: readonly ErrorCase[]): Failure {
  const error = raw.error;
  const contractId = error?.contractId ?? raw.calledContractId;
  const base = { method: raw.method, contractId, action: raw.action, raw: raw.raw };
  const id = (code: string): string => `${raw.method}:${contractId ?? ""}:${raw.action ?? ""}:${code}`;

  if (error?.type === "Contract" && typeof error.code === "number") {
    const code = `Contract #${error.code}`;
    const found = cases?.find((item) => item.value === error.code);
    return {
      ...base,
      id: id(code),
      code,
      title: found?.name ?? `Error ${error.code} del contrato`,
      explanation: found
        ? found.doc || `Así llama el contrato a su error ${error.code}.`
        : cases
          ? `El contrato no declara un error ${error.code} en su interfaz.`
          : "No se pudo leer la interfaz del contrato para ponerle nombre.",
      hostMessage: error.message,
    };
  }

  if (error) {
    const code = `${error.type}, ${error.code}`;
    const known = HOST_ERRORS[`${error.type},${error.code}`];
    return { ...base, id: id(code), code, title: known?.title ?? UNKNOWN, fix: known?.fix, hostMessage: error.message };
  }

  // Un `tx_failed` solo dice que falló una operación: el detalle está en su código.
  if (raw.opCode && (raw.txCode === undefined || raw.txCode === "tx_failed")) {
    const code = opName(raw.opCode);
    const known = OP_ERRORS[raw.opCode];
    return { ...base, id: id(code), code, title: known?.title ?? UNKNOWN, fix: known?.fix };
  }

  if (raw.txCode) {
    const code = txName(raw.txCode);
    const known = TX_ERRORS[raw.txCode];
    return { ...base, id: id(code), code, title: known?.title ?? UNKNOWN, fix: known?.fix };
  }

  return { ...base, id: id("?"), code: "Desconocido", title: UNKNOWN };
}

/**
 * Traduce las fallas y les pone nombre con la interfaz de cada contrato.
 * `casesOf` devuelve los errores que declara un contrato, o `undefined` si no se pudo leer.
 */
export async function resolveFailures(
  raws: readonly RawFailure[],
  casesOf: (contractId: string) => Promise<readonly ErrorCase[] | undefined>,
): Promise<Failure[]> {
  return Promise.all(
    raws.map(async (raw) => {
      const contractId = raw.error?.contractId ?? raw.calledContractId;
      const needsCases = raw.error?.type === "Contract" && contractId !== undefined;
      const cases = needsCases ? await casesOf(contractId).catch(() => undefined) : undefined;
      return describeFailure(raw, cases);
    }),
  );
}
