// Conexión con Stellar Testnet: billeteras (Stellar Wallets Kit), cliente del
// contrato de garantía, línea de confianza del PEN y canilla de prueba.

import { StellarWalletsKit } from "@creit.tech/stellar-wallets-kit/sdk";
import { defaultModules } from "@creit.tech/stellar-wallets-kit/modules/utils";
import { KitEventType, Networks as KitNetworks, SwkAppLightTheme } from "@creit.tech/stellar-wallets-kit/types";
import {
  Asset,
  BASE_FEE,
  Horizon,
  Networks,
  Operation,
  TransactionBuilder,
  contract,
} from "@stellar/stellar-sdk";

export const NETWORK = Networks.TESTNET;
export const RPC_URL = "https://soroban-testnet.stellar.org";
const HORIZON_URL = "https://horizon-testnet.stellar.org";

const env = import.meta.env;
/** Despliegue público en Testnet (ver docs/evidencia/GARANTIA-TESTNET.md). Se puede cambiar con un .env. */
const TESTNET = {
  garantia: "CBCM35I5KHBO5QJNWQVAHCULVOCO6XIAGV4LVIC2A3MTNY7KBS2OF2K5",
  canilla: "CDKJDZKAE3PDFQER6WH4X4JHE4RIOJVFI4QB4KPKWVROTBVO6ISEL7QD",
  penSac: "CAY3C6CMHGXCGRIBMOL7OFAGALTWRAIQXR7IODKSAVUS7L4MZPGVIDCZ",
  penEmisor: "GB25IFHOLW3IIYW6UPJG7VKHCDPCCWMA27W2455JK5HVLUJPKE4HI4JF",
};
export const CONFIG = {
  garantia: (env.VITE_GARANTIA_ID as string | undefined) || TESTNET.garantia,
  canilla: (env.VITE_CANILLA_ID as string | undefined) || TESTNET.canilla,
  penSac: (env.VITE_PEN_SAC as string | undefined) || TESTNET.penSac,
  penEmisor: (env.VITE_PEN_EMISOR as string | undefined) || TESTNET.penEmisor,
};

/** 7 decimales, como cualquier asset de Stellar. */
export const UNIDAD = 10_000_000n;

let address: string | undefined;
const listeners: ((a: string | undefined) => void)[] = [];

export function iniciarBilleteras(contenedor: HTMLElement): void {
  StellarWalletsKit.init({
    modules: defaultModules(),
    network: KitNetworks.TESTNET,
    // Mismo verde y tipografía que el resto de la web.
    theme: {
      ...SwkAppLightTheme,
      primary: "#0b6b4c",
      "primary-foreground": "#ffffff",
      "border-radius": "10px",
      "font-family": '"Inter", system-ui, sans-serif',
    },
  });
  StellarWalletsKit.on(KitEventType.STATE_UPDATED, (ev) => {
    address = ev.payload.address;
    listeners.forEach((l) => l(address));
  });
  StellarWalletsKit.on(KitEventType.DISCONNECT, () => {
    address = undefined;
    listeners.forEach((l) => l(address));
  });
  void StellarWalletsKit.createButton(contenedor);
}

export function alCambiarCuenta(fn: (a: string | undefined) => void): void {
  listeners.push(fn);
}

export function cuenta(): string | undefined {
  return address;
}

function firmar(xdr: string): Promise<{ signedTxXdr: string; signerAddress?: string }> {
  return StellarWalletsKit.signTransaction(xdr, { networkPassphrase: NETWORK, address });
}

// ---------- Contrato de garantía ----------

type Unit<T extends string> = { tag: T; values: undefined };
export type EstadoTag =
  | "Creada"
  | "Activa"
  | "EnSalida"
  | "Reclamada"
  | "EnDisputa"
  | "Cerrada"
  | "Cancelada";
export type ConceptoTag = "RentaImpaga" | "Servicios" | "Danos" | "Limpieza";

export interface Plazos {
  reclamo: bigint;
  respuesta: bigint;
  arbitro: bigint;
}
export interface Terminos {
  inquilino: string;
  arbitro: string;
  token: string;
  renta: bigint;
  monto: bigint;
  fin_contrato: bigint;
  plazos: Plazos;
  hash_contrato: Uint8Array;
  acta_entrada: Uint8Array;
}
export interface Rubro {
  concepto: Unit<ConceptoTag>;
  monto: bigint;
  prueba: Uint8Array;
}
export interface Garantia {
  dueno: string;
  terminos: Terminos;
  estado: Unit<EstadoTag>;
  saldo: bigint;
  acta_salida?: Uint8Array;
  salida_en: bigint;
  rubros: Rubro[];
  reclamado: bigint;
  reclamo_en: bigint;
  disputa_en: bigint;
  pagado_dueno: bigint;
  devuelto_inquilino: bigint;
}
export interface Acuerdo {
  propone: string;
  al_dueno: bigint;
  hash: Uint8Array;
}
export interface SalidaPropuesta {
  propone: string;
  acta: Uint8Array;
}
export interface Prorroga {
  propone: string;
  nuevo_fin: bigint;
}
export interface Historial {
  como_inquilino: number;
  devueltas_completas: number;
  como_dueno: number;
  con_reclamo: number;
  disputas: number;
}

/** Mensajes en castellano para los errores del contrato (por código). */
const ERRORES: Record<number, string> = {
  1: "El monto no es válido.",
  2: "La garantía no puede superar 3 rentas.",
  3: "El dueño, el inquilino y el árbitro tienen que ser cuentas distintas.",
  4: "Un plazo no es válido.",
  5: "No existe una garantía con ese número.",
  6: "Esa acción no corresponde al estado actual de la garantía.",
  7: "El acta de entrada no coincide con la que firmó el dueño.",
  8: "Tu cuenta no es parte de esta garantía.",
  9: "El plazo ya venció.",
  10: "Todavía no venció el plazo.",
  11: "El reclamo tiene que tener entre 1 y 10 rubros.",
  12: "Cada rubro necesita una prueba.",
  13: "El reclamo supera la garantía.",
  14: "El laudo no puede superar lo reclamado.",
  15: "No hay un acuerdo propuesto.",
  16: "El acuerdo lo tiene que aceptar la otra parte.",
  17: "Falta el archivo (hash vacío).",
  18: "No hay una salida propuesta para confirmar.",
  19: "La fecha de fin del contrato no es válida (tiene que ser futura, posterior a la actual y de hasta 5 años).",
  20: "No hay una prórroga propuesta.",
};

export function mensajeDeError(e: unknown): string {
  const texto = e instanceof Error ? e.message : String(e);
  const m = texto.match(/Error\(Contract, #(\d+)\)/);
  if (m) return ERRORES[Number(m[1])] ?? texto;
  if (/User declined|rejected/i.test(texto)) return "Cancelaste la firma en la billetera.";
  return texto;
}

type Res<T> = { isErr(): boolean; unwrap(): T; unwrapErr(): { message?: string; code?: number } };

function abrir<T>(r: unknown): T {
  const res = r as Res<T> | undefined;
  if (res && typeof res === "object" && "isErr" in res) {
    if (res.isErr()) {
      const err = res.unwrapErr();
      throw new Error(
        err.code !== undefined ? `Error(Contract, #${err.code})` : (err.message ?? "Error"),
      );
    }
    return res.unwrap();
  }
  return r as T;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Cliente = contract.Client & Record<string, (args?: any) => Promise<contract.AssembledTransaction<unknown>>>;

async function cliente(id: string): Promise<Cliente> {
  return (await contract.Client.from({
    contractId: id,
    networkPassphrase: NETWORK,
    rpcUrl: RPC_URL,
    publicKey: address,
    signTransaction: firmar,
  })) as Cliente;
}

function idGarantia(): string {
  if (!CONFIG.garantia) throw new Error("Falta VITE_GARANTIA_ID (el id del contrato desplegado).");
  return CONFIG.garantia;
}

/** Consulta de solo lectura (no pide firma). */
export async function leer<T>(metodo: string, args?: Record<string, unknown>): Promise<T> {
  const c = await cliente(idGarantia());
  const fn = c[metodo];
  if (!fn) throw new Error(`El contrato no tiene ${metodo}`);
  const tx = await fn(args);
  return abrir<T>(tx.result);
}

/** Llama al contrato firmando con la billetera conectada. */
export async function escribir<T>(metodo: string, args?: Record<string, unknown>): Promise<T> {
  if (!address) throw new Error("Conectá una billetera primero.");
  const c = await cliente(idGarantia());
  const fn = c[metodo];
  if (!fn) throw new Error(`El contrato no tiene ${metodo}`);
  const tx = await fn(args);
  abrir<T>(tx.result); // falla temprano si la simulación ya da error
  const enviado = await tx.signAndSend();
  return abrir<T>(enviado.result);
}

// ---------- PEN de prueba ----------

const horizon = new Horizon.Server(HORIZON_URL);

function pen(): Asset {
  if (!CONFIG.penEmisor) throw new Error("Falta VITE_PEN_EMISOR.");
  return new Asset("PEN", CONFIG.penEmisor);
}

/** Saldo de PEN, o undefined si la cuenta no tiene la línea de confianza. */
export async function saldoPen(a: string): Promise<bigint | undefined> {
  const acc = await horizon.loadAccount(a);
  const linea = acc.balances.find(
    (b) =>
      "asset_code" in b && b.asset_code === "PEN" && "asset_issuer" in b && b.asset_issuer === CONFIG.penEmisor,
  );
  if (!linea) return undefined;
  const [ent, dec = ""] = linea.balance.split(".");
  return BigInt(ent ?? "0") * UNIDAD + BigInt(dec.padEnd(7, "0").slice(0, 7));
}

/** Agrega la línea de confianza del PEN (una firma, paga quien la pide). */
export async function agregarPen(): Promise<void> {
  if (!address) throw new Error("Conectá una billetera primero.");
  const acc = await horizon.loadAccount(address);
  const tx = new TransactionBuilder(acc, { fee: BASE_FEE, networkPassphrase: NETWORK })
    .addOperation(Operation.changeTrust({ asset: pen() }))
    .setTimeout(120)
    .build();
  const { signedTxXdr } = await firmar(tx.toXDR());
  await horizon.submitTransaction(TransactionBuilder.fromXDR(signedTxXdr, NETWORK));
}

/** Pide 10.000 PEN de prueba a la canilla. */
export async function pedirPen(): Promise<void> {
  if (!address) throw new Error("Conectá una billetera primero.");
  if (!CONFIG.canilla) throw new Error("Falta VITE_CANILLA_ID.");
  const c = await cliente(CONFIG.canilla);
  const tx = await c["pedir"]!({ a: address });
  await tx.signAndSend();
}

// ---------- Utilidades ----------

export async function sha256(datos: Uint8Array): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", datos as BufferSource));
}

/** Hash de uno o más archivos: SHA-256 de los SHA-256 de cada archivo, ordenados por nombre. */
export async function hashArchivos(archivos: FileList | File[]): Promise<Uint8Array> {
  const lista = [...archivos];
  if (lista.length === 0) throw new Error("Elegí al menos un archivo.");
  // Se ordena por el hash de cada archivo, no por el nombre: así da lo mismo
  // si el navegador renombra un archivo al bajarlo (por ejemplo, "acta (1).json").
  const partes = (await Promise.all(lista.map(async (f) => sha256(new Uint8Array(await f.arrayBuffer()))))).sort(
    (a, b) => hex(a).localeCompare(hex(b)),
  );
  const todo = new Uint8Array(partes.length * 32);
  partes.forEach((p, i) => todo.set(p, i * 32));
  return sha256(todo);
}

export function hex(b: Uint8Array): string {
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
}

/** "1234.5" → 12345000000n (7 decimales). */
export function aUnidades(soles: string): bigint {
  const limpio = soles.replace(/\s/g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,7})?$/.test(limpio)) throw new Error(`Monto inválido: ${soles}`);
  const [ent, dec = ""] = limpio.split(".");
  return BigInt(ent!) * UNIDAD + BigInt(dec.padEnd(7, "0"));
}

export function soles(u: bigint): string {
  const n = Number(u) / Number(UNIDAD);
  return "S/ " + n.toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
