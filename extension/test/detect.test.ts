import assert from "node:assert/strict";
import { test } from "node:test";

import { Account, Contract, Keypair, TransactionBuilder } from "@stellar/stellar-sdk";

import { analyzeContract } from "../src/core/analyze.ts";
import { findContractIds, inspectRpcBody } from "../src/core/detect.ts";

const CONTRACT = "CBHRZ6DBDJNG2T2D2DZCU2BLFI5664DWG5OAI5M33HUVEDO2CC6VNMBM";
const OTHER = "CDHNNZMIFBYIIPCIRQVD4WC3BRWH6AMU5LHWPBXDM45JM7RJHYBAST3G";

function rpcBody(method: string, fee: string): string {
  const tx = new TransactionBuilder(new Account(Keypair.random().publicKey(), "0"), {
    fee,
    networkPassphrase: "Test SDF Network ; September 2015",
  })
    .addOperation(new Contract(OTHER).call("release"))
    .setTimeout(30)
    .build();
  return JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: { transaction: tx.toXDR() } });
}

test("encuentra los IDs válidos y descarta los que no lo son", () => {
  const invalid = `C${"A".repeat(55)}`;
  const text = `<a href="/c/${CONTRACT}">x</a> ${CONTRACT} ${invalid} G${"A".repeat(55)}`;
  assert.deepEqual(findContractIds(text), [CONTRACT]);
});

test("lee el contrato de adentro de una transacción", () => {
  const observation = inspectRpcBody(rpcBody("simulateTransaction", "100"));
  assert.deepEqual(observation.contractIds, [OTHER]);
  assert.deepEqual(observation.findings, []);
});

test("avisa cuando se envía con la comisión base", () => {
  const observation = inspectRpcBody(rpcBody("sendTransaction", "100"));
  assert.deepEqual(observation.findings.map((finding) => finding.signal), ["T-FE-01"]);
});

test("no avisa con una comisión más alta", () => {
  assert.deepEqual(inspectRpcBody(rpcBody("sendTransaction", "5000")).findings, []);
});

test("con dos operaciones la comisión base es el doble", () => {
  const build = (fee: string) => {
    const builder = new TransactionBuilder(new Account(Keypair.random().publicKey(), "0"), {
      fee,
      networkPassphrase: "Test SDF Network ; September 2015",
    });
    const tx = builder
      .addOperation(new Contract(OTHER).call("release"))
      .addOperation(new Contract(OTHER).call("release"))
      .setTimeout(30)
      .build();
    return JSON.stringify({ jsonrpc: "2.0", id: 1, method: "sendTransaction", params: { transaction: tx.toXDR() } });
  };
  assert.equal(inspectRpcBody(build("100")).findings.length, 1);
  assert.equal(inspectRpcBody(build("500")).findings.length, 0);
});

test("ignora cuerpos que no son JSON-RPC legible", () => {
  assert.deepEqual(inspectRpcBody("no es json"), { contractIds: [], findings: [], footprints: [] });
  const broken = JSON.stringify({ jsonrpc: "2.0", method: "sendTransaction", params: { transaction: "AAAA" } });
  assert.deepEqual(inspectRpcBody(broken), { contractIds: [], findings: [], footprints: [] });
});

test("un ID inválido se informa sin consultar la red", async () => {
  const report = await analyzeContract(`C${"A".repeat(55)}`);
  assert.equal(report.bps, undefined);
  assert.equal(report.findings[0]?.severity, "danger");
});
