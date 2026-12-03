import assert from "node:assert/strict";
import { test } from "node:test";

import { scoreContract, type ContractFacts } from "../src/core/signals.ts";

const healthy: ContractFacts = {
  ttlDays: 120,
  builtIn: false,
  buildVerified: true,
  functions: ["submit", "get"],
  invocations: 500,
  errors: 5,
  ageDays: 200,
};

const severityOf = (facts: ContractFacts, signal: string) =>
  scoreContract(facts).findings.find((finding) => finding.signal === signal)?.severity;

test("un contrato sano queda arriba de 80", () => {
  const score = scoreContract(healthy);
  assert.ok(score.bps > 8000, String(score.bps));
  assert.ok(score.findings.every((finding) => finding.severity === "ok" || finding.severity === "info"));
});

test("el TTL bajo avisa y baja el índice", () => {
  assert.equal(severityOf({ ...healthy, ttlDays: 3 }, "C-TT-01"), "warning");
  assert.equal(severityOf({ ...healthy, ttlDays: 20 }, "C-TT-01"), "info");
  assert.equal(severityOf({ ...healthy, ttlDays: undefined }, "C-TT-01"), "info");
  assert.ok(scoreContract({ ...healthy, ttlDays: 3 }).bps < scoreContract(healthy).bps);
});

test("el build sin verificar avisa", () => {
  assert.equal(severityOf({ ...healthy, buildVerified: false }, "C-BV-01"), "warning");
});

test("una cuenta sola que puede actualizar el código avisa", () => {
  const facts = { ...healthy, functions: ["submit", "upgrade"], admin: `G${"A".repeat(55)}` };
  assert.equal(severityOf(facts, "C-UP-01"), "warning");
  assert.ok(scoreContract(facts).bps < scoreContract(healthy).bps);
});

test("sin dato de errores no se afirma que todo termina bien", () => {
  assert.equal(severityOf({ ...healthy, errors: undefined }, "C-US-01"), "info");
});

test("no encontrar una función de actualización no suma a favor", () => {
  const finding = scoreContract(healthy).findings.find((item) => item.signal === "C-UP-01");
  assert.equal(finding?.outcome, "absent");
});

test("muchos errores bajan el índice", () => {
  assert.ok(scoreContract({ ...healthy, errors: 200 }).bps < scoreContract(healthy).bps);
});

test("el índice siempre queda entre 0 y 10000", () => {
  for (const facts of [healthy, { builtIn: false }, { builtIn: true }, { ...healthy, ttlDays: 0, errors: 500 }]) {
    const { bps } = scoreContract(facts);
    assert.ok(Number.isInteger(bps) && bps >= 0 && bps <= 10_000, String(bps));
  }
});
