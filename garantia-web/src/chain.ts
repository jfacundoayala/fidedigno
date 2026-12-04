// Conexión con Stellar Testnet: billeteras (Stellar Wallets Kit), cliente del
// contrato de garantía, línea de confianza del PEN y canilla de prueba.

// El kit de billeteras y el SDK de Stellar se cargan con import() dinámico:
// así la portada pinta sin esperar a bajar ese código.

import type { Asset, Horizon, contract } from "@stellar/stellar-sdk";

const sdk = () => import("@stellar/stellar-sdk");

/** Passphrase de Testnet (igual a Networks.TESTNET del SDK). */
export const NETWORK = "Test SDF Network ; September 2015";
export const RPC_URL = "https://soroban-testnet.stellar.org";
const HORIZON_URL = "https://horizon-testnet.stellar.org";

const env = import.meta.env;
/** Despliegue público en Testnet (ver docs/evidencia/GARANTIA-TESTNET.md). Se puede cambiar con un .env. */
const TESTNET = {
  garantia: "CCYHYD6MZ52SONJJWAAXZGETMHC3JQVPEXAQDT6JCQCQMQJLBWURKIFC",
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

async function cargarKit() {
  const [{ StellarWalletsKit }, { defaultModules }, { KitEventType, Networks: KitNetworks, SwkAppLightTheme }] =
    await Promise.all([
      import("@creit.tech/stellar-wallets-kit/sdk"),
      import("@creit.tech/stellar-wallets-kit/modules/utils"),
      import("@creit.tech/stellar-wallets-kit/types"),
    ]);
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
  return StellarWalletsKit;
}

let kitPromesa: ReturnType<typeof cargarKit> | undefined;
function kit(): ReturnType<typeof cargarKit> {
  kitPromesa ??= cargarKit().catch((e) => {
    kitPromesa = undefined; // permite reintentar
    throw e;
  });
  return kitPromesa;
}

/** El modal del kit trae su título fijo en inglés. Lo traducimos mientras está abierto. */
function traducirModal(): void {
  const cambiar = () => {
    const recorrido = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = recorrido.nextNode(); n; n = recorrido.nextNode()) {
      const t = n.nodeValue?.trim();
      if (t === "Connect Wallet") n.nodeValue = "Conectar billetera";
      else if (t === "Install") n.nodeValue = "Instalar";
    }
  };
  const vigia = new MutationObserver(cambiar);
  vigia.observe(document.body, { childList: true, subtree: true, characterData: true });
  setTimeout(() => vigia.disconnect(), 60_000);
  cambiar();
}

export function iniciarBilleteras(contenedor: HTMLElement): void {
  const boton = document.createElement("button");
  boton.type = "button";
  const pintar = (a: string | undefined) => {
    boton.textContent = a ? `${a.slice(0, 4)}…${a.slice(-4)}` : "Conectar billetera";
    boton.setAttribute("aria-label", a ? `Billetera conectada ${a}` : "Conectar billetera");
  };
  pintar(address);
  listeners.push(pintar);
  boton.addEventListener("click", () => {
    void kit()
      .then((k) => {
        if (address) return k.profileModal();
        traducirModal();
        return k.authModal().then(() => undefined);
      })
      .catch(() => {
        // Cerrar el modal sin elegir billetera no es un error.
      });
  });
  contenedor.replaceChildren(boton);
  const cargar = () =>
    void kit().catch(() => {
      contenedor.textContent = "No se pudieron cargar las billeteras. Recarga la página.";
    });
  // El kit pesa unos 250 kB. Se carga cuando la página ya se pintó, para no frenar la portada.
  const enReposo = () =>
    "requestIdleCallback" in window ? window.requestIdleCallback(cargar, { timeout: 1500 }) : setTimeout(cargar, 200);
  if (document.readyState === "complete") enReposo();
  else window.addEventListener("load", enReposo, { once: true });
}

export function alCambiarCuenta(fn: (a: string | undefined) => void): void {
  listeners.push(fn);
}

export function cuenta(): string | undefined {
  return address;
}

/** Firma con la cuenta que está conectada AHORA (no la que había al crear el cliente). */
async function firmar(xdr: string): Promise<{ signedTxXdr: string; signerAddress?: string }> {
  const k = await kit();
  if (!address) throw new Error("Conecta tu billetera antes de firmar.");
  // Si la billetera dice estar en otra red, no se firma. Algunas no informan su red.
  const red = await k.getNetwork().catch(() => undefined);
  if (red?.networkPassphrase && red.networkPassphrase !== NETWORK) {
    throw new Error("Tu billetera está en otra red. Cámbiala a Testnet y vuelve a intentar.");
  }
  const firmada = await k.signTransaction(xdr, { networkPassphrase: NETWORK, address });
  if (firmada.signerAddress && firmada.signerAddress !== address) {
    throw new Error("La billetera firmó con otra cuenta. Elige la cuenta conectada y vuelve a intentar.");
  }
  // Avisa a la pantalla que ya está firmada y falta la confirmación de la red.
  window.dispatchEvent(new Event("fidedigno:firmada"));
  return firmada;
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
  /** Huella del laudo o del acuerdo con que se cerró (los despliegues viejos no la tienen). */
  hash_cierre?: Uint8Array;
}
export interface Acuerdo {
  propone: string;
  al_dueno: bigint;
  hash: Uint8Array;
}
export interface SalidaPropuesta {
  propone: string;
  acta: Uint8Array;
  /** Cuándo se propuso (vence con el plazo de respuesta, o un día como mínimo). */
  en?: bigint;
}
export interface Prorroga {
  propone: string;
  nuevo_fin: bigint;
  en?: bigint;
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
  1: "El monto no es válido. La garantía debe ser de al menos S/ 100.00 y ningún monto puede ser negativo ni superar el saldo.",
  2: "La garantía no puede superar 3 rentas.",
  3: "El propietario, el inquilino y el árbitro deben ser cuentas distintas.",
  4: "Cada plazo debe respetar el mínimo de este despliegue y durar como máximo 1 año.",
  5: "No existe una garantía con ese número.",
  6: "Esa acción no corresponde al estado actual de la garantía.",
  7: "El acta de entrada no coincide con la que firmó el propietario.",
  8: "Tu cuenta no es parte de esta garantía.",
  9: "El plazo ya venció.",
  10: "Todavía no venció el plazo.",
  11: "El reclamo debe incluir entre 1 y 10 rubros.",
  12: "Cada rubro necesita una prueba.",
  13: "El reclamo supera la garantía.",
  14: "El laudo no puede superar lo reclamado.",
  15: "No hay un acuerdo propuesto.",
  16: "Esta propuesta la tiene que aceptar la otra parte.",
  17: "Falta un archivo (hash vacío). Adjunta el contrato, el acta o la prueba.",
  18: "No hay una salida propuesta para confirmar.",
  19: "La fecha de fin del contrato no es válida o ya pasó (debe ser una fecha futura, de hasta 5 años desde hoy).",
  20: "No hay una prórroga propuesta.",
  21: "La otra parte cambió la propuesta. Recarga la página y revísala antes de firmar.",
  22: "Los términos cambiaron. Revísalos antes de depositar.",
  23: "Este contrato solo acepta el PEN configurado.",
  24: "Tu cuenta no tiene pagos pendientes para retirar.",
  25: "La propuesta venció sin respuesta. Pídele a la otra parte que la haga de nuevo.",
};

/** Mínimos del contrato (MIN_MONTO y el piso absoluto MIN_PLAZO). */
export const MIN_MONTO = 100n * UNIDAD;
export const MIN_PLAZO = 120n;
/** Mínimo recomendado en producción: 72 horas. */
export const MIN_PLAZO_PRODUCCION = 72n * 3600n;

let minPlazoPromesa: Promise<bigint> | undefined;
/** El plazo mínimo que fijó este despliegue en su constructor. */
export function minPlazo(): Promise<bigint> {
  minPlazoPromesa ??= leer<bigint>("min_plazo").catch((e) => {
    minPlazoPromesa = undefined;
    throw e;
  });
  return minPlazoPromesa;
}

/** La transacción salió firmada pero la red todavía no la confirmó. */
const PENDIENTE =
  "La transacción se envió y la red todavía no la confirma. Espera unos segundos y vuelve a cargar la garantía antes de intentar de nuevo.";

export function mensajeDeError(e: unknown): string {
  const texto =
    e instanceof Error
      ? e.message
      : e && typeof e === "object" && "message" in e && typeof (e as { message: unknown }).message === "string"
        ? (e as { message: string }).message
        : String(e);
  const m = texto.match(/Error\(Contract, #(\d+)\)/);
  if (m) return ERRORES[Number(m[1])] ?? texto;
  if (/User declined|rejected/i.test(texto)) return "Cancelaste la firma en la billetera.";
  if (/timeout|timed out|TRY_AGAIN_LATER|still pending|Waited/i.test(texto)) return PENDIENTE;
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

// Bajar el wasm para leer el spec es lo caro: se hace una sola vez por contrato.
const base = new Map<string, Promise<contract.Client>>();

async function cliente(id: string): Promise<Cliente> {
  let p = base.get(id);
  if (!p) {
    p = sdk()
      .then(({ contract: c }) =>
        c.Client.from({ contractId: id, networkPassphrase: NETWORK, rpcUrl: RPC_URL, signTransaction: firmar }),
      )
      .catch((e) => {
        base.delete(id); // permite reintentar si falló la red
        throw e;
      });
    base.set(id, p);
  }
  const b = await p;
  // Cliente liviano con la cuenta actual (el spec ya está bajado).
  const { contract: c } = await sdk();
  return new c.Client(b.spec, { ...b.options, publicKey: address, signTransaction: firmar }) as Cliente;
}

function idGarantia(): string {
  if (!CONFIG.garantia) throw new Error("La app no está bien configurada.");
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
  if (!address) throw new Error("Conecta una billetera primero.");
  const c = await cliente(idGarantia());
  const fn = c[metodo];
  if (!fn) throw new Error(`El contrato no tiene ${metodo}`);
  const tx = await fn(args);
  abrir<T>(tx.result); // falla temprano si la simulación ya da error
  const enviado = await tx.signAndSend();
  return abrir<T>(enviado.result);
}

// ---------- PEN de prueba ----------

let horizonPromesa: Promise<Horizon.Server> | undefined;
function horizon(): Promise<Horizon.Server> {
  horizonPromesa ??= sdk().then(({ Horizon: H }) => new H.Server(HORIZON_URL));
  return horizonPromesa;
}

async function pen(): Promise<Asset> {
  if (!CONFIG.penEmisor) throw new Error("La app no está bien configurada.");
  const { Asset: A } = await sdk();
  return new A("PEN", CONFIG.penEmisor);
}

/** Saldo de PEN, o undefined si la cuenta no tiene la línea de confianza. */
export async function saldoPen(a: string): Promise<bigint | undefined> {
  const acc = await (await horizon()).loadAccount(a);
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
  if (!address) throw new Error("Conecta una billetera primero.");
  const { BASE_FEE, Operation, TransactionBuilder } = await sdk();
  const h = await horizon();
  const acc = await h.loadAccount(address);
  const tx = new TransactionBuilder(acc, { fee: BASE_FEE, networkPassphrase: NETWORK })
    .addOperation(Operation.changeTrust({ asset: await pen() }))
    .setTimeout(120)
    .build();
  const { signedTxXdr } = await firmar(tx.toXDR());
  await h.submitTransaction(TransactionBuilder.fromXDR(signedTxXdr, NETWORK));
}

/** Pide 10,000 PEN de prueba a la canilla. */
export async function pedirPen(): Promise<void> {
  if (!address) throw new Error("Conecta una billetera primero.");
  if (!CONFIG.canilla) throw new Error("La app no está bien configurada.");
  const c = await cliente(CONFIG.canilla);
  const tx = await c["pedir"]!({ a: address });
  await tx.signAndSend();
}

// ---------- Utilidades ----------

export async function sha256(datos: Uint8Array): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", datos as BufferSource));
}

/** Hash de uno o más archivos: SHA-256 de los SHA-256 de cada archivo, ordenados por hash. */
export async function hashArchivos(archivos: FileList | File[]): Promise<Uint8Array> {
  const lista = [...archivos];
  if (lista.length === 0) throw new Error("Elige al menos un archivo.");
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
  // En Perú se escribe S/ 3,356.50. La coma separa miles y el punto, decimales.
  const sinSimbolos = soles.replace(/[\sS\/]/g, "");
  // La coma solo se acepta como separador de miles (grupos de 3). "3356,50" se rechaza.
  if (!/^(\d{1,3}(,\d{3})+|\d+)(\.\d{1,7})?$/.test(sinSimbolos)) {
    throw new Error(`Monto inválido (${soles}). Escríbelo como 3,356.50 o 3356.50.`);
  }
  const limpio = sinSimbolos.replace(/,/g, "");
  const [ent, dec = ""] = limpio.split(".");
  return BigInt(ent!) * UNIDAD + BigInt(dec.padEnd(7, "0"));
}

/** 67120000000n → "S/ 6,712.00" (con BigInt, sin pasar por Number). */
export function soles(u: bigint): string {
  const neg = u < 0n;
  const a = neg ? -u : u;
  const centavos = (a + UNIDAD / 200n) / (UNIDAD / 100n); // redondea al centavo
  const ent = (centavos / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const dec = (centavos % 100n).toString().padStart(2, "0");
  return `${neg ? "-" : ""}S/ ${ent}.${dec}`;
}
