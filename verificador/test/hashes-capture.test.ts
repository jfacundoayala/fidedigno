import assert from "node:assert/strict";
import { test } from "node:test";

import {
  decodeAccountId,
  encodeAccountId,
  hammingDistance,
  perceptualHash,
  sha256Hex,
  toGrayscale,
  verifyCaptureSignature,
} from "../src/index.ts";
import { newIssuer, signCapture, syntheticImage, upscale } from "./helpers.ts";

const ANCHOR = { ledger: 5_929_442, hash: "ab".repeat(32) };

test("SHA-256 coincide con el vector de prueba conocido", async () => {
  assert.equal(
    await sha256Hex("abc"),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  );
});

test("la huella perceptual no cambia al agrandar la imagen", () => {
  const image = syntheticImage(1);
  const bigger = upscale(image);
  assert.equal(
    perceptualHash(image.gray, image.width, image.height),
    perceptualHash(bigger.gray, bigger.width, bigger.height),
  );
});

test("la huella perceptual tolera ruido leve y distingue imágenes distintas", () => {
  const image = syntheticImage(1);
  const noisy = { ...image, gray: image.gray.map((value, i) => Math.min(255, value + (i % 3))) };
  const other = syntheticImage(4);

  const base = perceptualHash(image.gray, image.width, image.height);
  assert.ok(hammingDistance(base, perceptualHash(noisy.gray, noisy.width, noisy.height)) <= 4);
  assert.ok(hammingDistance(base, perceptualHash(other.gray, other.width, other.height)) > 10);
});

test("convierte RGBA a escala de grises", () => {
  const rgba = new Uint8Array([255, 255, 255, 255, 0, 0, 0, 255, 255, 0, 0, 255]);
  assert.deepEqual([...toGrayscale(rgba)], [255, 0, 76]);
});

test("codifica y decodifica direcciones de Stellar", () => {
  // Cuenta de prueba usada en docs/evidencia/TESTNET.md.
  const address = "GCJ24M745K64LRZOQYHKEFDZPTCVKPKO4FBW2GJYNBO5VMN342NBL5MZ";
  assert.equal(encodeAccountId(decodeAccountId(address)), address);

  const corrupted = address.slice(0, -1) + (address.endsWith("A") ? "B" : "A");
  assert.throws(() => decodeAccountId(corrupted), /inválida/);
});

test("acepta una captura firmada y rechaza una alterada", async () => {
  const issuer = await newIssuer();
  const capture = await signCapture(issuer, syntheticImage(1), ANCHOR);

  assert.equal(await verifyCaptureSignature(capture), true);
  assert.equal(await verifyCaptureSignature({ ...capture, anchorLedger: capture.anchorLedger - 1 }), false);
  assert.equal(await verifyCaptureSignature({ ...capture, hash: "00".repeat(32) }), false);

  const other = await newIssuer();
  assert.equal(await verifyCaptureSignature({ ...capture, issuer: other.address }), false);
});
