// Utilidades de prueba: imágenes sintéticas y capturas firmadas.

import {
  captureDigest,
  encodeAccountId,
  perceptualHash,
  sha256Hex,
  toHex,
  type CaptureRecord,
  type Location,
} from "../src/index.ts";

export interface TestIssuer {
  readonly address: string;
  readonly privateKey: CryptoKey;
}

export async function newIssuer(): Promise<TestIssuer> {
  const pair = (await crypto.subtle.generateKey("Ed25519", true, ["sign", "verify"])) as CryptoKeyPair;
  const raw = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
  return { address: encodeAccountId(raw), privateKey: pair.privateKey };
}

export interface TestImage {
  readonly gray: Uint8Array;
  readonly width: number;
  readonly height: number;
}

/** Imagen sintética en escala de grises. `seed` cambia el contenido. */
export function syntheticImage(seed: number, width = 90, height = 80): TestImage {
  const gray = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const v = y / height;
      const value = 128 + 100 * Math.sin((u * (3 + seed) + v * (2 + seed * 2)) * Math.PI);
      gray[y * width + x] = Math.max(0, Math.min(255, Math.round(value)));
    }
  }
  return { gray, width, height };
}

/** Duplica el tamaño de una imagen repitiendo cada píxel. */
export function upscale(image: TestImage): TestImage {
  const width = image.width * 2;
  const height = image.height * 2;
  const gray = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      gray[y * width + x] = image.gray[(y >> 1) * image.width + (x >> 1)]!;
    }
  }
  return { gray, width, height };
}

export async function hashesOf(image: TestImage): Promise<{ hash: string; perceptualHash: string }> {
  return {
    hash: await sha256Hex(image.gray),
    perceptualHash: perceptualHash(image.gray, image.width, image.height),
  };
}

export async function signCapture(
  issuer: TestIssuer,
  image: TestImage,
  anchor: { ledger: number; hash: string },
  location?: Location,
): Promise<CaptureRecord> {
  const unsigned = {
    version: 2 as const,
    ...(await hashesOf(image)),
    anchorLedger: anchor.ledger,
    anchorHash: anchor.hash,
    location,
    issuer: issuer.address,
  };
  const signature = await crypto.subtle.sign(
    "Ed25519",
    issuer.privateKey,
    (await captureDigest(unsigned)) as BufferSource,
  );
  return { ...unsigned, signature: toHex(new Uint8Array(signature)) };
}
