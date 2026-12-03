import assert from "node:assert/strict";
import { test } from "node:test";

import {
  captureDetailsHash,
  captureDigest,
  captureMessage,
  decodeAccountId,
  encodeAccountId,
  hammingDistance,
  perceptualHash,
  sha256Hex,
  toHex,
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

test("el mensaje de captura coincide con el que arma el contrato", async () => {
  // Mismo caso que la prueba `el_mensaje_de_captura_coincide_con_el_del_modulo` del contrato.
  const capture = {
    version: 2 as const,
    hash: "01".repeat(32),
    perceptualHash: "0f".repeat(8),
    anchorLedger: 1000,
    anchorHash: "ab".repeat(32),
    location: { latE6: -12_046_400, lonE6: -77_042_800 },
    issuer: "GCJ24M745K64LRZOQYHKEFDZPTCVKPKO4FBW2GJYNBO5VMN342NBL5MZ",
  };

  assert.equal(
    await captureDetailsHash(capture),
    "eabc6fadf4c6677de61ce832fc759523fd3a9611abd1584d683f79e485005100",
  );
  assert.equal(
    toHex(await captureDigest(capture)),
    "cc320186b23900a9a3ec3336ce4738b344ed576b53cf658db04806b566d6b003",
  );
  assert.equal(
    await captureMessage(capture),
    [
      "fidedigno:captura:v2",
      capture.hash,
      "1000",
      await captureDetailsHash(capture),
      capture.issuer,
    ].join("\n"),
  );
});
