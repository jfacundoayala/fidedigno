// Página de captura firmada con ancla de red.
//
// Calcula las huellas de la imagen en el dispositivo, toma el último ledger
// de Stellar como ancla y pide al emisor que firme el registro. La imagen no
// se envía a ningún lado.

import { isConnected, requestAccess, signMessage } from "@stellar/freighter-api";

import {
  captureDetailsHash,
  captureMessage,
  decodeAccountId,
  encodeAccountId,
  perceptualHash,
  sha256Hex,
  toGrayscale,
  toHex,
  verifyCaptureSignature,
  type CaptureRecord,
  type Location,
  type UnsignedCapture,
} from "../../verificador/src/index.ts";
import { captureDigest } from "../../verificador/src/capture.ts";

const RPC_URL = "https://soroban-testnet.stellar.org";
const NETWORK_PASSPHRASE = "Test SDF Network ; September 2015";

/** Quien firma: una wallet o una clave de prueba generada en el navegador. */
interface Signer {
  readonly address: string;
  readonly label: string;
  /** Firma el texto de la captura como indica SEP-53 y devuelve la firma en hexadecimal. */
  sign(capture: UnsignedCapture): Promise<string>;
}

interface ImageHashes {
  readonly hash: string;
  readonly perceptualHash: string;
}

let signer: Signer | undefined;
let image: ImageHashes | undefined;
let location: Location | undefined;
let record: CaptureRecord | undefined;

function el<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Falta el elemento #${id}`);
  return found as T;
}

function status(id: string, text: string, error = false): void {
  const target = el(id);
  target.textContent = text;
  target.classList.toggle("error", error);
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function refresh(): void {
  el<HTMLButtonElement>("btn-firmar").disabled = !(signer && image);
}

// --- 1. Quién firma -----------------------------------------------------------

function base64ToHex(value: string): string {
  return toHex(Uint8Array.from(atob(value), (char) => char.charCodeAt(0)));
}

async function connectWallet(): Promise<Signer> {
  const installed = await isConnected();
  if (installed.error || !installed.isConnected) {
    throw new Error("No se encontró la extensión Freighter en este navegador");
  }
  const access = await requestAccess();
  if (access.error || !access.address) {
    throw new Error(access.error?.message ?? "La wallet no dio acceso a la cuenta");
  }
  const address = access.address;
  return {
    address,
    label: "Freighter",
    async sign(capture) {
      const signed = await signMessage(await captureMessage(capture), {
        address,
        networkPassphrase: NETWORK_PASSPHRASE,
      });
      if (signed.error || !signed.signedMessage) {
        throw new Error(signed.error?.message ?? "La wallet no firmó el mensaje");
      }
      const { signedMessage } = signed;
      return typeof signedMessage === "string"
        ? base64ToHex(signedMessage)
        : toHex(new Uint8Array(signedMessage));
    },
  };
}

/** Clave de un solo uso para probar el flujo sin wallet. No se guarda. */
async function demoSigner(): Promise<Signer> {
  const pair = (await crypto.subtle.generateKey("Ed25519", false, ["sign", "verify"])) as CryptoKeyPair;
  const publicKey = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
  return {
    address: encodeAccountId(publicKey),
    label: "Clave de prueba",
    async sign(capture) {
      const digest = await captureDigest(capture);
      const signature = await crypto.subtle.sign("Ed25519", pair.privateKey, digest as BufferSource);
      return toHex(new Uint8Array(signature));
    },
  };
}

async function chooseSigner(create: () => Promise<Signer>): Promise<void> {
  try {
    status("firmante", "Conectando…");
    signer = await create();
    status("firmante", `${signer.label}: ${signer.address}`);
  } catch (error) {
    signer = undefined;
    status("firmante", messageOf(error), true);
  }
  refresh();
}

// --- 2. Imagen ----------------------------------------------------------------

async function hashImage(file: File): Promise<ImageHashes> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Este navegador no permite leer la imagen");
    context.drawImage(bitmap, 0, 0);
    const pixels = context.getImageData(0, 0, bitmap.width, bitmap.height);
    return {
      hash: await sha256Hex(bytes),
      perceptualHash: perceptualHash(toGrayscale(pixels.data), bitmap.width, bitmap.height),
    };
  } finally {
    bitmap.close();
  }
}

async function onFile(): Promise<void> {
  const file = el<HTMLInputElement>("archivo").files?.[0];
  if (!file) return;
  const preview = el<HTMLImageElement>("vista");
  image = undefined;
  try {
    status("imagen-estado", "Calculando huellas…");
    image = await hashImage(file);
    URL.revokeObjectURL(preview.src);
    preview.src = URL.createObjectURL(file);
    preview.hidden = false;
    el("h-sha").textContent = image.hash;
    el("h-perceptual").textContent = image.perceptualHash;
    el("huellas").hidden = false;
    status("imagen-estado", "");
  } catch {
    preview.hidden = true;
    el("huellas").hidden = true;
    status("imagen-estado", "El archivo no es una imagen legible", true);
  }
  refresh();
}

// --- 3. Ubicación -------------------------------------------------------------

function addLocation(): void {
  if (!navigator.geolocation) {
    status("ubicacion", "Este dispositivo no informa la ubicación", true);
    return;
  }
  status("ubicacion", "Pidiendo la ubicación…");
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      location = {
        latE6: Math.round(coords.latitude * 1e6),
        lonE6: Math.round(coords.longitude * 1e6),
      };
      status("ubicacion", `${(location.latE6 / 1e6).toFixed(5)}, ${(location.lonE6 / 1e6).toFixed(5)}`);
    },
    () => {
      location = undefined;
      status("ubicacion", "No se pudo obtener la ubicación. La captura sigue sin ella.", true);
    },
    { enableHighAccuracy: true, timeout: 15_000 },
  );
}

// --- 4. Firma -----------------------------------------------------------------

interface LatestLedger {
  readonly id: string;
  readonly sequence: number;
}

async function latestLedger(): Promise<LatestLedger> {
  const response = await fetch(RPC_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getLatestLedger" }),
  });
  const body = (await response.json()) as { result?: LatestLedger };
  if (!response.ok || !body.result) throw new Error("La red no devolvió el último ledger");
  return body.result;
}

async function signCapture(): Promise<void> {
  if (!signer || !image) return;
  const button = el<HTMLButtonElement>("btn-firmar");
  button.disabled = true;
  el("resultado").hidden = true;
  try {
    status("firma-estado", "Consultando el último ledger…");
    const anchor = await latestLedger();
    const unsigned: UnsignedCapture = {
      version: 2,
      hash: image.hash,
      perceptualHash: image.perceptualHash,
      anchorLedger: anchor.sequence,
      anchorHash: anchor.id,
      location,
      issuer: signer.address,
    };

    status("firma-estado", "Esperando la firma…");
    const signed: CaptureRecord = { ...unsigned, signature: await signer.sign(unsigned) };
    if (!(await verifyCaptureSignature(signed))) {
      throw new Error("La firma recibida no corresponde a este registro");
    }
    record = signed;
    await showResult(signed);
    status("firma-estado", "");
  } catch (error) {
    record = undefined;
    status("firma-estado", messageOf(error), true);
  }
  refresh();
}

async function showResult(capture: CaptureRecord): Promise<void> {
  el("verificacion").textContent = "Firma comprobada con el módulo de verificación.";
  el("mensaje").textContent = await captureMessage(capture);

  const rows: ReadonlyArray<readonly [string, string]> = [
    ["hash", capture.hash],
    ["anchor_ledger", String(capture.anchorLedger)],
    ["capture.details_hash", await captureDetailsHash(capture)],
    ["capture.signature", capture.signature],
    ["capture_key del emisor", toHex(decodeAccountId(capture.issuer))],
  ];
  const list = el("datos");
  list.replaceChildren(
    ...rows.flatMap(([name, value]) => {
      const term = document.createElement("dt");
      term.textContent = name;
      const detail = document.createElement("dd");
      detail.textContent = value;
      return [term, detail];
    }),
  );
  el("resultado").hidden = false;
}

function download(): void {
  if (!record) return;
  const blob = new Blob([JSON.stringify(record, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `captura-${record.anchorLedger}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
}

el("btn-wallet").addEventListener("click", () => void chooseSigner(connectWallet));
el("btn-demo").addEventListener("click", () => void chooseSigner(demoSigner));
el("archivo").addEventListener("change", () => void onFile());
el("btn-ubicacion").addEventListener("click", addLocation);
el("btn-firmar").addEventListener("click", () => void signCapture());
el("btn-descargar").addEventListener("click", download);
