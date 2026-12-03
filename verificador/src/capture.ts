// Registro de captura firmado con ancla de red.
//
// La página de captura arma este registro en el momento de tomar la imagen y
// lo firma con la clave del emisor. El ancla es un ledger reciente de
// Stellar: su hash no se podía conocer antes de que ese ledger cerrara.
//
// La firma sigue SEP-53, que es lo que hacen las wallets al firmar un
// mensaje: SHA-256 del prefijo más el mensaje, y firma Ed25519 sobre ese
// resultado. El contrato de verificación arma el mismo mensaje y comprueba la
// misma firma.

import { fromHex, sha256Hex } from "./hashes.ts";

export interface Location {
  /** Latitud y longitud en microgrados (grados × 1.000.000), como enteros. */
  readonly latE6: number;
  readonly lonE6: number;
}

export interface CaptureRecord {
  readonly version: 2;
  /** SHA-256 de la imagen, en hexadecimal. */
  readonly hash: string;
  /** dHash de la imagen, en hexadecimal. */
  readonly perceptualHash: string;
  readonly anchorLedger: number;
  /** Hash del ledger ancla, en hexadecimal. */
  readonly anchorHash: string;
  readonly location?: Location;
  /** Dirección de Stellar del emisor. */
  readonly issuer: string;
  /** Firma del mensaje de captura, en hexadecimal. */
  readonly signature: string;
}

export type UnsignedCapture = Omit<CaptureRecord, "signature">;

/** Prefijo que agregan las wallets al firmar un mensaje (SEP-53). */
const SIGNED_MESSAGE_PREFIX = "Stellar Signed Message:\n";

/**
 * Huella de los datos de la captura que el contrato no usa: huella
 * perceptual, hash del ledger ancla y ubicación. Es el `details_hash` del
 * contrato.
 */
export function captureDetailsHash(capture: UnsignedCapture): Promise<string> {
  const lines = [
    capture.perceptualHash,
    capture.anchorHash,
    capture.location ? `${capture.location.latE6},${capture.location.lonE6}` : "",
  ];
  return sha256Hex(lines.join("\n"));
}

/**
 * Texto que firma el emisor. Tiene un formato fijo para que sea reproducible
 * y es el que hay que pasarle a la wallet.
 */
export async function captureMessage(capture: UnsignedCapture): Promise<string> {
  const lines = [
    `fidedigno:captura:v${capture.version}`,
    capture.hash,
    String(capture.anchorLedger),
    await captureDetailsHash(capture),
    capture.issuer,
  ];
  return lines.join("\n");
}

/** Lo que efectivamente se firma: SHA-256 del prefijo de SEP-53 más el mensaje. */
export async function captureDigest(capture: UnsignedCapture): Promise<Uint8Array> {
  return fromHex(await sha256Hex(SIGNED_MESSAGE_PREFIX + (await captureMessage(capture))));
}

/** Comprueba la firma del emisor sobre el registro de captura. */
export async function verifyCaptureSignature(capture: CaptureRecord): Promise<boolean> {
  try {
    const key = await crypto.subtle.importKey(
      "raw",
      decodeAccountId(capture.issuer) as BufferSource,
      "Ed25519",
      false,
      ["verify"],
    );
    return await crypto.subtle.verify(
      "Ed25519",
      key,
      fromHex(capture.signature) as BufferSource,
      (await captureDigest(capture)) as BufferSource,
    );
  } catch {
    return false;
  }
}

// --- Direcciones de Stellar (strkey) ---------------------------------------

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const ACCOUNT_ID_VERSION = 6 << 3; // las direcciones de cuenta empiezan con "G"

function crc16(bytes: Uint8Array): number {
  let crc = 0;
  for (const byte of bytes) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc;
}

/** Codifica una clave pública Ed25519 de 32 bytes como dirección G... */
export function encodeAccountId(publicKey: Uint8Array): string {
  if (publicKey.length !== 32) throw new Error("La clave pública debe tener 32 bytes");
  const payload = new Uint8Array(35);
  payload[0] = ACCOUNT_ID_VERSION;
  payload.set(publicKey, 1);
  const crc = crc16(payload.subarray(0, 33));
  payload[33] = crc & 0xff;
  payload[34] = crc >> 8;

  let bits = 0n;
  for (const byte of payload) bits = (bits << 8n) | BigInt(byte);
  let out = "";
  for (let i = 55; i >= 0; i--) out += BASE32[Number((bits >> BigInt(i * 5)) & 31n)];
  return out;
}

/** Devuelve la clave pública de 32 bytes de una dirección G... */
export function decodeAccountId(address: string): Uint8Array {
  if (!/^G[A-Z2-7]{55}$/.test(address)) throw new Error("Dirección de Stellar inválida");
  let bits = 0n;
  for (const char of address) bits = (bits << 5n) | BigInt(BASE32.indexOf(char));
  const payload = new Uint8Array(35);
  for (let i = 34; i >= 0; i--) {
    payload[i] = Number(bits & 0xffn);
    bits >>= 8n;
  }
  const crc = crc16(payload.subarray(0, 33));
  if (payload[0] !== ACCOUNT_ID_VERSION || payload[33] !== (crc & 0xff) || payload[34] !== crc >> 8) {
    throw new Error("Dirección de Stellar inválida");
  }
  return payload.slice(1, 33);
}
