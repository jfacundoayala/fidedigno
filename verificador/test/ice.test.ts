import assert from "node:assert/strict";
import { test } from "node:test";

import { bondFor, computeIce, maxLevel, type Outcomes } from "../src/index.ts";

// Los tres ejemplos de docs/MARCO-DE-VERIFICACION.md (primer hito del contrato).
const FORWARDED: Outcomes = {
  "S-CA-01": "absent",
  "S-CO-01": "absent",
  "S-EX-01": "absent",
  "S-AT-02": "absent",
  "S-OR-02": "favor",
  "S-CS-01": "absent",
};
const SIGNED_NO_LOCATION: Outcomes = { ...FORWARDED, "S-CA-01": "favor", "S-CO-01": "favor" };
const SIGNED_WRONG_DATE: Outcomes = {
  ...FORWARDED,
  "S-CA-01": "favor",
  "S-CO-01": "against",
  "S-EX-01": "favor",
};

test("imagen reenviada sin captura firmada: ICE 0,43", () => {
  const ice = computeIce(FORWARDED);
  assert.deepEqual(ice.odds, ["189", "250"]); // 0,756
  assert.equal(ice.bps, 4305);
  assert.equal(maxLevel(ice.bps, false), 0);
});

test("captura firmada sin ubicación: ICE 0,97 y nivel alto", () => {
  const ice = computeIce(SIGNED_NO_LOCATION);
  assert.deepEqual(ice.odds, ["30", "1"]); // la familia de captura da 21,6 y se limita a 20
  assert.equal(ice.bps, 9677);
  assert.equal(maxLevel(ice.bps, true), 3);
});

test("captura firmada con fecha fuera de la ventana: ICE 0,78 y solo nivel bajo", () => {
  const ice = computeIce(SIGNED_WRONG_DATE);
  assert.deepEqual(ice.odds, ["18", "5"]); // 3,6
  assert.equal(ice.bps, 7826);
  assert.equal(maxLevel(ice.bps, true), 1);
});

test("el producto de una familia también se limita por abajo", () => {
  const ice = computeIce({
    ...FORWARDED,
    "S-CO-01": "against",
    "S-EX-01": "against",
    "S-AT-02": "against",
  });
  // Captura: 0,7 × 0,1 × 0,15 × 0,1 = 0,00105, limitado a 1/20. Odds = 1/20 × 1,5.
  assert.deepEqual(ice.odds, ["3", "40"]);
});

test("sin captura firmada no se alcanzan los niveles que la exigen", () => {
  assert.equal(maxLevel(9_900, false), 1);
  assert.equal(maxLevel(9_900, true), 3);
});

test("rechaza señales faltantes o resultados no permitidos", () => {
  const { "S-CS-01": _, ...incomplete } = FORWARDED;
  assert.throws(() => computeIce(incomplete), /Falta el resultado de la señal S-CS-01/);
  assert.throws(() => computeIce({ ...FORWARDED, "S-CA-01": "against" }), /no admite/);
});

test("la fianza coincide con la del contrato", () => {
  const unit = 10_000_000n;
  assert.equal(bondFor(9_677, 100n * unit, 2, unit / 10n), 64_600_000n);
  assert.equal(bondFor(7_826, 100n * unit, 1, unit / 10n), 217_400_000n);
  assert.equal(bondFor(10_000, 100n * unit, 3, unit / 10n), unit / 10n);
});
