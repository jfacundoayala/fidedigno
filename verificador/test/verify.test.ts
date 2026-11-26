import assert from "node:assert/strict";
import { test } from "node:test";

import { verifyEvidence, type Context, type Evidence, type LedgerInfo } from "../src/index.ts";
import { hashesOf, newIssuer, signCapture, syntheticImage, upscale, type TestIssuer } from "./helpers.ts";

const ANCHOR = { ledger: 5_929_442, hash: "ab".repeat(32) };
const CLOSE_TIME = 1_795_670_800;
const LIMA = { latE6: -12_046_400, lonE6: -77_042_800 };
const AREQUIPA = { latE6: -16_409_000, lonE6: -71_537_500 };

const LEDGERS = new Map<number, LedgerInfo>([[ANCHOR.ledger, { hash: ANCHOR.hash, closeTime: CLOSE_TIME }]]);

function context(overrides: Partial<Context> = {}): Context {
  return {
    milestone: {
      from: CLOSE_TIME - 3_600,
      until: CLOSE_TIME + 3_600,
      place: { ...LIMA, radiusKm: 5 },
      requiredFields: ["descripcion"],
    },
    knownPerceptualHashes: [],
    similarityThreshold: 6,
    getLedger: async (sequence) => LEDGERS.get(sequence),
    ...overrides,
  };
}

async function signedEvidence(issuer: TestIssuer, location?: typeof LIMA): Promise<Evidence> {
  const image = syntheticImage(1);
  return {
    ...(await hashesOf(image)),
    readable: true,
    issuer: issuer.address,
    capture: await signCapture(issuer, image, ANCHOR, location),
    storageUrl: "https://ejemplo.invalid/evidencia/1",
    declaration: { descripcion: "Entrega de 50 cajas" },
  };
}

test("captura firmada sin ubicación: aceptada con ICE 0,9677 y nivel alto", async () => {
  const result = await verifyEvidence(await signedEvidence(await newIssuer()), context());

  assert.ok(result.accepted);
  assert.equal(result.iceBps, 9677);
  assert.equal(result.maxLevel, 3);
  assert.equal(result.anchorLedger, ANCHOR.ledger);
  assert.equal(result.outcomes["S-EX-01"], "absent");
});

test("imagen reenviada sin captura: ICE 0,4305 y ningún nivel", async () => {
  const issuer = await newIssuer();
  const { capture: _, ...forwarded } = await signedEvidence(issuer);

  const result = await verifyEvidence(forwarded, context());

  assert.ok(result.accepted);
  assert.equal(result.iceBps, 4305);
  assert.equal(result.maxLevel, 0);
});

test("captura firmada con fecha fuera de la ventana: ICE 0,7826 y solo nivel bajo", async () => {
  const evidence = await signedEvidence(await newIssuer(), LIMA);
  const late = context({
    milestone: { ...context().milestone, from: CLOSE_TIME + 60, until: CLOSE_TIME + 3_600 },
  });

  const result = await verifyEvidence(evidence, late);

  assert.ok(result.accepted);
  assert.equal(result.outcomes["S-CO-01"], "against");
  assert.equal(result.outcomes["S-EX-01"], "favor");
  assert.equal(result.iceBps, 7826);
  assert.equal(result.maxLevel, 1);
});

test("una ubicación lejos del lugar declarado cuenta en contra", async () => {
  const result = await verifyEvidence(await signedEvidence(await newIssuer(), AREQUIPA), context());

  assert.ok(result.accepted);
  assert.equal(result.outcomes["S-EX-01"], "against");
  assert.ok(result.iceBps < 9677);
});

test("el hito anterior del mismo emisor cuenta a favor; el de otro, en contra", async () => {
  const issuer = await newIssuer();
  const evidence = await signedEvidence(issuer);

  const same = await verifyEvidence(
    evidence,
    context({ previous: { issuer: issuer.address, anchorLedger: ANCHOR.ledger - 100 } }),
  );
  const other = await verifyEvidence(
    evidence,
    context({ previous: { issuer: (await newIssuer()).address, anchorLedger: ANCHOR.ledger - 100 } }),
  );

  assert.ok(same.accepted && other.accepted);
  assert.equal(same.outcomes["S-CS-01"], "favor");
  assert.equal(other.outcomes["S-CS-01"], "against");
  assert.ok(same.iceBps > other.iceBps);
});

test("rechaza una imagen similar a una ya usada, aunque cambie de tamaño", async () => {
  const issuer = await newIssuer();
  const original = await hashesOf(syntheticImage(1));
  const resized = upscale(syntheticImage(1));
  const evidence: Evidence = {
    ...(await hashesOf(resized)),
    readable: true,
    issuer: issuer.address,
    capture: await signCapture(issuer, resized, ANCHOR),
    storageUrl: "https://ejemplo.invalid/evidencia/2",
    declaration: { descripcion: "Entrega de 50 cajas" },
  };
  assert.notEqual(evidence.hash, original.hash);

  const result = await verifyEvidence(
    evidence,
    context({ knownPerceptualHashes: [original.perceptualHash] }),
  );

  assert.deepEqual(result, { accepted: false, rule: "OR-01", reason: "Existe una imagen similar ya usada" });
});

test("rechaza capturas que no pasan las reglas bloqueantes", async () => {
  const issuer = await newIssuer();
  const evidence = await signedEvidence(issuer);
  const ruleOf = async (e: Evidence, c: Context = context()) => {
    const result = await verifyEvidence(e, c);
    return result.accepted ? "aceptada" : result.rule;
  };

  assert.equal(await ruleOf({ ...evidence, readable: false }), "LE-01");
  assert.equal(await ruleOf({ ...evidence, declaration: { descripcion: "  " } }), "CP-01");
  assert.equal(await ruleOf({ ...evidence, storageUrl: undefined }), "PE-01");
  assert.equal(await ruleOf({ ...evidence, issuer: (await newIssuer()).address }), "AT-01");
  assert.equal(await ruleOf({ ...evidence, hash: "00".repeat(32) }), "S-CA-01");
  assert.equal(
    await ruleOf({ ...evidence, capture: { ...evidence.capture!, signature: "00".repeat(64) } }),
    "S-CA-01",
  );
  // Ancla inventada: el ledger existe, pero su hash es otro.
  const fake = new Map([[ANCHOR.ledger, { hash: "cd".repeat(32), closeTime: CLOSE_TIME }]]);
  assert.equal(await ruleOf(evidence, context({ getLedger: async (s) => fake.get(s) })), "CO-00");
  assert.equal(await ruleOf(evidence, context({ getLedger: async () => undefined })), "CO-00");
});

test("el resultado es reproducible", async () => {
  const evidence = await signedEvidence(await newIssuer(), LIMA);

  const first = await verifyEvidence(evidence, context());
  const second = await verifyEvidence(evidence, context());

  assert.deepEqual(first, second);
  assert.ok(first.accepted);
  assert.match(first.signalsHash, /^[0-9a-f]{64}$/);
});
