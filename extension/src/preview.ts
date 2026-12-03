// Página de prueba: corre el mismo panel y el mismo análisis que la extensión,
// pero sin las APIs del navegador, para poder verlo en cualquier pestaña.

import "./injected.ts";

import { Account, Address, Contract, Keypair, TransactionBuilder, nativeToScVal, type xdr } from "@stellar/stellar-sdk";

import { analyzeContract } from "./core/analyze.ts";
import { findContractIds } from "./core/detect.ts";
import { observeRpc } from "./core/footprint.ts";
import { PAGE_MESSAGE } from "./messages.ts";
import { createPanel } from "./panel.ts";
import { candidateText } from "./scan.ts";
import { createTracker } from "./tracker.ts";

const TESTNET_RPC = "https://soroban-testnet.stellar.org";
const VERIFICATION = "CBHRZ6DBDJNG2T2D2DZCU2BLFI5664DWG5OAI5M33HUVEDO2CC6VNMBM";
const EVIDENCE = "584937c9572edbe443fbd82e7c1dcb9538a4dadefba919556aebdaf4c3ad093c";
const ESCROW = "CDHNNZMIFBYIIPCIRQVD4WC3BRWH6AMU5LHWPBXDM45JM7RJHYBAST3G";
const XLM = "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";

const panel = createPanel();
const reports = new Map<string, ReturnType<typeof analyzeContract>>();
const analyze = (id: string) => {
  const cached = reports.get(id) ?? analyzeContract(id, "/explorer");
  reports.set(id, cached);
  return cached;
};
const tracker = createTracker(panel, analyze);
// Solo en esta página de prueba: deja ver el panel desde la consola.
(window as unknown as { fidedignoPanel?: HTMLElement }).fidedignoPanel = panel.root;
tracker.addContracts(findContractIds(candidateText(document)));

window.addEventListener("message", (event) => {
  const data = event.data as { source?: unknown; body?: unknown; response?: unknown } | null;
  if (event.source !== window || data?.source !== PAGE_MESSAGE || typeof data.body !== "string") return;
  const response = typeof data.response === "string" ? data.response : undefined;
  const lookup = {
    networkOf: (id: string) => analyze(id).then((report) => report.network),
    errorCasesOf: (id: string) => analyze(id).then((report) => report.errorCases),
  };
  void observeRpc(data.body, response, lookup).then((observation) => {
    tracker.addContracts(observation.contractIds);
    tracker.addTransactionFindings(observation.findings);
    tracker.addFailures(observation.failures);
  });
});

// Lo que sigue simula lo que haría una dApp.

function call(url: string, method: string, contractId: string, fn: string, ...args: xdr.ScVal[]): void {
  const tx = new TransactionBuilder(new Account(Keypair.random().publicKey(), "0"), {
    fee: "100",
    networkPassphrase: "Test SDF Network ; September 2015",
  })
    .addOperation(new Contract(contractId).call(fn, ...args))
    .setTimeout(30)
    .build();
  void fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: { transaction: tx.toXDR() } }),
  });
}

const hex = (value: string): Uint8Array => Uint8Array.from(value.match(/../g) ?? [], (pair) => parseInt(pair, 16));

// Al cargar, consulta en Testnet el estado de la evidencia del hito (solo lectura).
call(TESTNET_RPC, "simulateTransaction", VERIFICATION, "get", nativeToScVal(hex(EVIDENCE), { type: "bytes" }));

document.querySelector("#enviar")?.addEventListener("click", () => {
  // Consulta el estado del escrow en Testnet (solo lectura)...
  call(TESTNET_RPC, "simulateTransaction", ESCROW, "state");
  // ...y envía con la comisión base. Va al servidor local, no a la red.
  call("/rpc", "sendTransaction", ESCROW, "release", nativeToScVal(hex(EVIDENCE), { type: "bytes" }));
});

// Fallas de ejemplo. Las simulaciones van a Testnet y son de solo lectura: no envían nada.

const on = (id: string, run: () => void): void => document.querySelector(`#${id}`)?.addEventListener("click", run);
const zero = nativeToScVal(new Uint8Array(32), { type: "bytes" });

// El escrow no tiene fondos: el contrato responde con su error 3.
on("falla-contrato", () => call(TESTNET_RPC, "simulateTransaction", ESCROW, "release", zero));
// La función no existe en el contrato.
on("falla-funcion", () => call(TESTNET_RPC, "simulateTransaction", ESCROW, "liberar"));
// El argumento es de otro tipo y el contrato se detiene.
on("falla-argumento", () => call(TESTNET_RPC, "simulateTransaction", ESCROW, "release", nativeToScVal(7, { type: "u32" })));
// Una cuenta que no existe intenta transferir XLM: falla el contrato del activo.
on("falla-activo", () =>
  call(
    TESTNET_RPC,
    "simulateTransaction",
    XLM,
    "transfer",
    new Address(Keypair.random().publicKey()).toScVal(),
    new Address(ESCROW).toScVal(),
    nativeToScVal(10n, { type: "i128" }),
  ),
);
// El servidor local responde como la red cuando rechaza un envío o cuando la transacción falla.
on("falla-envio", () => call("/rpc?caso=secuencia", "sendTransaction", ESCROW, "release", zero));
on("falla-ejecucion", () => call("/rpc?caso=recursos", "getTransaction", ESCROW, "release", zero));
