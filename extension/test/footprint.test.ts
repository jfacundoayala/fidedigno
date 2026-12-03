import assert from "node:assert/strict";
import { test } from "node:test";

import { describeKey, lifeFinding } from "../src/core/footprint.ts";

const CONTRACT = "CBHRZ6DBDJNG2T2D2DZCU2BLFI5664DWG5OAI5M33HUVEDO2CC6VNMBM";
const action = { action: "release", contractId: CONTRACT, keys: [] };
const one = (days: number, unknown = 0) => ({ entries: [{ label: "x", days }], unknown });

test("el margen de una acción es el del dato que vence primero", () => {
  const finding = lifeFinding(action, {
    entries: [
      { label: "la instancia", days: 59.4 },
      { label: "el código", days: 6.9 },
      { label: "el dato", days: 120 },
    ],
    unknown: 0,
  });
  assert.equal(finding?.severity, "warning");
  assert.match(finding?.title ?? "", /release.*6 días/);
  assert.match(finding?.detail ?? "", /3 datos.*el código/);
});

test("avisa según los días que quedan", () => {
  assert.equal(lifeFinding(action, one(3))?.severity, "warning");
  assert.equal(lifeFinding(action, one(20))?.severity, "info");
  assert.equal(lifeFinding(action, one(45))?.severity, "ok");
});

test("no da por buena una acción con datos que no se pudieron leer", () => {
  const finding = lifeFinding(action, one(45, 2));
  assert.equal(finding?.severity, "info");
  assert.match(finding?.detail ?? "", /2 datos más/);
});

test("sin datos no hay aviso", () => {
  assert.equal(lifeFinding(action, { entries: [], unknown: 0 }), undefined);
});

test("nombra cada tipo de dato y saltea los temporales", () => {
  assert.match(describeKey({ contract_code: { hash: "5f752146aa" } }) ?? "", /código `5f752146…`/);
  const data = { contract: CONTRACT, durability: "persistent" };
  assert.match(describeKey({ contract_data: { ...data, key: "ledger_key_contract_instance" } }) ?? "", /instancia de `CBHR…NMBM`/);
  assert.match(describeKey({ contract_data: { ...data, key: { vec: [{ symbol: "Record" }] } } }) ?? "", /dato `Record`/);
  assert.equal(describeKey({ contract_data: { ...data, durability: "temporary", key: { symbol: "Nonce" } } }), undefined);
});
