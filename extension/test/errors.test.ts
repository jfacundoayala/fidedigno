import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { Account, Address, Contract, Keypair, TransactionBuilder, xdr } from "@stellar/stellar-sdk";

import {
  ASSET_CONTRACT_ERRORS,
  describeFailure,
  errorsFromEvents,
  inspectFailures,
  parseErrorText,
  resolveFailures,
  type ErrorCase,
  type RawFailure,
} from "../src/core/errors.ts";

const ESCROW = "CDHNNZMIFBYIIPCIRQVD4WC3BRWH6AMU5LHWPBXDM45JM7RJHYBAST3G";
const VERIFICATION = "CBHRZ6DBDJNG2T2D2DZCU2BLFI5664DWG5OAI5M33HUVEDO2CC6VNMBM";
const XLM = "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";

/** Respuestas reales de Testnet, guardadas el 27/11/2026. */
const REAL = JSON.parse(readFileSync(new URL("./fixtures/simulaciones.json", import.meta.url), "utf8")) as Record<
  string,
  { body: string; response: string }
>;

/** Errores que declara el escrow de ejemplo en su interfaz. */
const ESCROW_CASES: ErrorCase[] = [
  { value: 1, name: "InvalidAmount", doc: "" },
  { value: 2, name: "NotCreated", doc: "" },
  { value: 3, name: "NotFunded", doc: "" },
  { value: 4, name: "EvidenceNotVerified", doc: "" },
  { value: 5, name: "NotInitialized", doc: "" },
];

function real(name: string): RawFailure {
  const fixture = REAL[name];
  assert.ok(fixture, `falta la respuesta guardada "${name}"`);
  const [failure] = inspectFailures(fixture.body, fixture.response);
  assert.ok(failure, `"${name}" no dio ninguna falla`);
  return failure;
}

function envelope(fn = "release"): string {
  return new TransactionBuilder(new Account(Keypair.random().publicKey(), "0"), {
    fee: "100",
    networkPassphrase: "Test SDF Network ; September 2015",
  })
    .addOperation(new Contract(ESCROW).call(fn))
    .setTimeout(30)
    .build()
    .toXDR();
}

const request = (method: string, params: unknown): string => JSON.stringify({ jsonrpc: "2.0", id: 1, method, params });
const reply = (result: unknown): string => JSON.stringify({ jsonrpc: "2.0", id: 1, result });

/** Evento de diagnóstico de error, como los que emite el entorno. */
function errorEvent(contractId: string, error: xdr.ScError, message: string): string {
  const event = new xdr.ContractEvent({
    ext: xdr.ExtensionPoint.v0(),
    contractId: (Address.fromString(contractId).toScAddress() as Extract<xdr.ScAddress, { contractId: unknown }>).contractId,
    type: xdr.ContractEventType.diagnostic,
    body: xdr.ContractEventBody.v0(
      new xdr.ContractEventV0({
        topics: [xdr.ScVal.scvSymbol("error"), xdr.ScVal.scvError(error)],
        data: xdr.ScVal.scvString(message),
      }),
    ),
  });
  return new xdr.DiagnosticEvent({ inSuccessfulContractCall: false, event }).toXDR("base64");
}

function failedResult(inner: xdr.InvokeHostFunctionResult): string {
  return new xdr.TransactionResult({
    feeCharged: xdr.Int64.fromString("100"),
    result: xdr.TransactionResultResult.txFailed([xdr.OperationResult.opInner(xdr.OperationResultTr.invokeHostFunction(inner))]),
    ext: xdr.TransactionResultExt.v0(),
  }).toXDR("base64");
}

function rejectedResult(result: xdr.TransactionResultResult): string {
  return new xdr.TransactionResult({
    feeCharged: xdr.Int64.fromString("100"),
    result,
    ext: xdr.TransactionResultExt.v0(),
  }).toXDR("base64");
}

// --- Caso 1: error propio del contrato ---

test("un error del contrato sale con el nombre que declara su interfaz", () => {
  const raw = real("contrato");
  assert.equal(raw.method, "simulate");
  assert.equal(raw.action, "release");
  assert.deepEqual(raw.error, { type: "Contract", code: 3, contractId: ESCROW, message: undefined });
  assert.equal(raw.raw, "HostError: Error(Contract, #3)");

  const failure = describeFailure(raw, ESCROW_CASES);
  assert.equal(failure.title, "NotFunded");
  assert.equal(failure.code, "Contract #3");
  assert.equal(failure.contractId, ESCROW);
  assert.equal(failure.fix, undefined, "no se inventa un paso para un error propio del contrato");
});

test("usa la descripción del autor del contrato cuando existe", () => {
  const cases = [{ value: 3, name: "NotFunded", doc: "El escrow todavía no recibió los fondos." }];
  assert.equal(describeFailure(real("contrato"), cases).explanation, "El escrow todavía no recibió los fondos.");
});

test("sin la interfaz deja el número y avisa que no la pudo leer", () => {
  const failure = describeFailure(real("contrato"));
  assert.equal(failure.title, "Error 3 del contrato");
  assert.match(failure.explanation ?? "", /No se pudo leer la interfaz/);
});

test("avisa si el contrato no declara ese número", () => {
  const failure = describeFailure(real("contrato"), [{ value: 9, name: "Otro", doc: "" }]);
  assert.equal(failure.title, "Error 3 del contrato");
  assert.match(failure.explanation ?? "", /no declara un error 3/);
});

test("el error de un contrato de activos se traduce con la tabla fija", () => {
  const raw = real("sacSinCuenta");
  assert.equal(raw.error?.contractId, XLM);
  assert.equal(raw.error?.message, "account entry is missing");
  const failure = describeFailure(raw, ASSET_CONTRACT_ERRORS);
  assert.equal(failure.title, "AccountMissingError");
  assert.equal(failure.explanation, "La cuenta no existe en esta red.");
  assert.equal(failure.hostMessage, "account entry is missing");
});

test("en una cadena de llamadas culpa al contrato que emitió el error, no al que llamó la página", () => {
  // El escrow llama al contrato de verificación, que falla; el error sube sin cambios.
  const inner = xdr.ScError.sceContract(13);
  const events = [
    errorEvent(VERIFICATION, inner, "record not found"),
    errorEvent(ESCROW, inner, "escalating Ok(ScErrorType::Contract) frame-exit to Err"),
  ];
  const [raw] = inspectFailures(
    request("simulateTransaction", { transaction: envelope() }),
    reply({ error: "HostError: Error(Contract, #13)", events }),
  );
  assert.equal(raw?.calledContractId, ESCROW);
  assert.equal(raw?.error?.contractId, VERIFICATION);
  assert.equal(raw?.error?.message, "record not found");
});

test("si el contrato de afuera cambia el error, se informa el suyo", () => {
  const events = [
    errorEvent(VERIFICATION, xdr.ScError.sceContract(13), "record not found"),
    errorEvent(ESCROW, xdr.ScError.sceContract(4), "escalating Ok(ScErrorType::Contract) frame-exit to Err"),
  ];
  const [raw] = inspectFailures(
    request("simulateTransaction", { transaction: envelope() }),
    reply({ error: "HostError: Error(Contract, #4)", events }),
  );
  assert.equal(raw?.error?.code, 4);
  assert.equal(raw?.error?.contractId, ESCROW);
});

test("pide la interfaz del contrato que emitió el error", async () => {
  const asked: string[] = [];
  const [failure] = await resolveFailures([real("contrato")], async (id) => {
    asked.push(id);
    return ESCROW_CASES;
  });
  assert.deepEqual(asked, [ESCROW]);
  assert.equal(failure?.title, "NotFunded");
});

test("si no se puede leer la interfaz, la falla igual se informa", async () => {
  const [failure] = await resolveFailures([real("contrato")], () => Promise.reject(new Error("sin red")));
  assert.equal(failure?.title, "Error 3 del contrato");
});

// --- Caso 2: error del entorno ---

test("función que no existe", () => {
  const failure = describeFailure(real("funcionInexistente"));
  assert.equal(failure.code, "WasmVm, MissingValue");
  assert.equal(failure.title, "La función llamada no existe en el contrato");
  assert.equal(failure.hostMessage, "trying to invoke non-existent contract function");
  assert.equal(failure.action, "no_existe");
});

test("argumento de otro tipo", () => {
  const failure = describeFailure(real("argumentoMalTipo"));
  assert.equal(failure.code, "WasmVm, InvalidAction");
  assert.equal(failure.title, "El contrato se detuvo sin devolver un error con nombre");
  assert.equal(failure.hostMessage, "VM call trapped: UnreachableCodeReached");
});

test("contrato que no existe", () => {
  const failure = describeFailure(real("contratoInexistente"));
  assert.equal(failure.code, "Storage, MissingValue");
  assert.match(failure.title, /no existe en esta red/);
  assert.ok(failure.fix);
});

for (const [text, title] of [
  ["Error(Auth, InvalidAction)", "Falta la autorización de una dirección que el contrato exige"],
  ["Error(Storage, ExceededLimit)", "La llamada tocó datos que la transacción no declaró"],
  ["Error(Budget, ExceededLimit)", "La llamada supera el límite de cómputo o de memoria de la red"],
  ["Error(Value, InvalidInput)", "Un argumento tiene un tipo o un formato que el contrato no acepta"],
] as const) {
  test(`traduce ${text}`, () => {
    const [raw] = inspectFailures(
      request("simulateTransaction", { transaction: envelope() }),
      reply({ error: `HostError: ${text}\n\nEvent log (newest first):\n   0: [Diagnostic Event] ...` }),
    );
    assert.ok(raw);
    const failure = describeFailure(raw);
    assert.equal(failure.title, title);
    assert.ok(failure.fix);
    // Sin eventos de diagnóstico se atribuye al contrato que llamó la página.
    assert.equal(failure.contractId, ESCROW);
  });
}

test("lee el error también de los eventos de diagnóstico", () => {
  const event = errorEvent(ESCROW, xdr.ScError.sceAuth(xdr.ScErrorCode.scecInvalidAction), "Unauthorized function call for address");
  assert.deepEqual(errorsFromEvents([event]), [
    { type: "Auth", code: "InvalidAction", contractId: ESCROW, message: "Unauthorized function call for address" },
  ]);
});

// --- Caso 3: la red rechaza el envío ---

for (const [name, result, title] of [
  ["txBAD_SEQ", xdr.TransactionResultResult.txBadSeq(), "El número de secuencia no coincide con el de la cuenta"],
  ["txINSUFFICIENT_FEE", xdr.TransactionResultResult.txInsufficientFee(), "La comisión no alcanza"],
  ["txTOO_LATE", xdr.TransactionResultResult.txTooLate(), "La transacción venció antes de entrar"],
  ["txBAD_AUTH", xdr.TransactionResultResult.txBadAuth(), "Falta una firma o se firmó para otra red"],
  ["txNO_ACCOUNT", xdr.TransactionResultResult.txNoAccount(), "La cuenta de origen no existe en esta red"],
  ["txINSUFFICIENT_BALANCE", xdr.TransactionResultResult.txInsufficientBalance(), "La cuenta no tiene saldo para pagar la comisión"],
  ["txSOROBAN_INVALID", xdr.TransactionResultResult.txSorobanInvalid(), "Los datos de recursos de la transacción no son válidos"],
] as const) {
  test(`rechazo al enviar: ${name}`, () => {
    const [raw] = inspectFailures(
      request("sendTransaction", { transaction: envelope() }),
      reply({ status: "ERROR", hash: "00", errorResultXdr: rejectedResult(result) }),
    );
    assert.equal(raw?.method, "send");
    assert.equal(raw?.action, "release");
    const failure = describeFailure(raw as RawFailure);
    assert.equal(failure.code, name);
    assert.equal(failure.title, title);
    assert.ok(failure.fix);
  });
}

test("un envío aceptado no es una falla", () => {
  const body = request("sendTransaction", { transaction: envelope() });
  assert.deepEqual(inspectFailures(body, reply({ status: "PENDING", hash: "00" })), []);
});

// --- Caso 4: la transacción entra y falla ---

for (const [name, inner, title] of [
  ["INVOKE_HOST_FUNCTION_TRAPPED", xdr.InvokeHostFunctionResult.invokeHostFunctionTrapped(), "El contrato falló al ejecutarse"],
  [
    "INVOKE_HOST_FUNCTION_RESOURCE_LIMIT_EXCEEDED",
    xdr.InvokeHostFunctionResult.invokeHostFunctionResourceLimitExceeded(),
    "La llamada usó más recursos que los declarados",
  ],
  [
    "INVOKE_HOST_FUNCTION_ENTRY_ARCHIVED",
    xdr.InvokeHostFunctionResult.invokeHostFunctionEntryArchived(),
    "La llamada usa datos archivados",
  ],
  [
    "INVOKE_HOST_FUNCTION_INSUFFICIENT_REFUNDABLE_FEE",
    xdr.InvokeHostFunctionResult.invokeHostFunctionInsufficientRefundableFee(),
    "La comisión de recursos no alcanza para el alquiler o los eventos",
  ],
] as const) {
  test(`falla al ejecutarse: ${name}`, () => {
    const [raw] = inspectFailures(
      request("getTransaction", { hash: "00" }),
      reply({ status: "FAILED", resultXdr: failedResult(inner), envelopeXdr: envelope() }),
    );
    assert.equal(raw?.method, "execute");
    assert.equal(raw?.calledContractId, ESCROW);
    const failure = describeFailure(raw as RawFailure);
    assert.equal(failure.code, name);
    assert.equal(failure.title, title);
  });
}

test("una falla al ejecutarse con eventos de diagnóstico nombra el error del contrato", () => {
  const [raw] = inspectFailures(
    request("getTransaction", { hash: "00" }),
    reply({
      status: "FAILED",
      resultXdr: failedResult(xdr.InvokeHostFunctionResult.invokeHostFunctionTrapped()),
      envelopeXdr: envelope(),
      diagnosticEventsXdr: [errorEvent(ESCROW, xdr.ScError.sceContract(3), "escalating")],
    }),
  );
  assert.equal(describeFailure(raw as RawFailure, ESCROW_CASES).title, "NotFunded");
});

test("una transacción que sigue en curso o salió bien no es una falla", () => {
  const body = request("getTransaction", { hash: "00" });
  assert.deepEqual(inspectFailures(body, reply({ status: "NOT_FOUND" })), []);
  assert.deepEqual(inspectFailures(body, reply({ status: "SUCCESS" })), []);
});

// --- Códigos desconocidos y entradas rotas ---

test("un código que no está en las tablas muestra el original", () => {
  const [raw] = inspectFailures(
    request("simulateTransaction", { transaction: envelope() }),
    reply({ error: "HostError: Error(Crypto, InternalError)" }),
  );
  const failure = describeFailure(raw as RawFailure);
  assert.equal(failure.title, "Sin traducción para este código");
  assert.equal(failure.code, "Crypto, InternalError");
  assert.equal(failure.raw, "HostError: Error(Crypto, InternalError)");
  assert.equal(failure.fix, undefined);
});

test("un error con un formato desconocido no se pierde", () => {
  const [raw] = inspectFailures(request("simulateTransaction", { transaction: envelope() }), reply({ error: "algo nuevo" }));
  const failure = describeFailure(raw as RawFailure);
  assert.equal(failure.title, "Sin traducción para este código");
  assert.equal(failure.raw, "algo nuevo");
});

test("una simulación que sale bien no es una falla", () => {
  const body = request("simulateTransaction", { transaction: envelope() });
  assert.deepEqual(inspectFailures(body, reply({ transactionData: "AAAA", minResourceFee: "100" })), []);
  assert.deepEqual(inspectFailures(REAL.verificacion?.body ?? "", REAL.verificacion?.response), []);
});

test("entradas rotas o enormes no rompen nada", () => {
  const body = request("simulateTransaction", { transaction: "no es xdr" });
  assert.deepEqual(inspectFailures("no es json", "tampoco"), []);
  assert.deepEqual(inspectFailures(body, undefined), []);
  assert.deepEqual(inspectFailures(body, "[null, 3, {}]"), []);
  assert.deepEqual(inspectFailures("[null]", reply({ error: "x" })), []);

  const [broken] = inspectFailures(body, reply({ error: "HostError: Error(Contract, #3)", events: ["no es xdr", 7, null] }));
  assert.equal(broken?.error?.code, 3);
  assert.equal(broken?.calledContractId, undefined);

  const [huge] = inspectFailures(body, reply({ error: `Error(Contract, #3) ${"x".repeat(50_000)}` }));
  assert.ok((huge?.raw.length ?? 0) <= 4001);

  const [badResult] = inspectFailures(
    request("sendTransaction", { transaction: envelope() }),
    reply({ status: "ERROR", errorResultXdr: "no es xdr" }),
  );
  assert.equal(describeFailure(badResult as RawFailure).title, "Sin traducción para este código");
});

test("lee varias llamadas de un mismo pedido", () => {
  const body = JSON.stringify([
    { jsonrpc: "2.0", id: "a", method: "simulateTransaction", params: { transaction: envelope("fund") } },
    { jsonrpc: "2.0", id: "b", method: "simulateTransaction", params: { transaction: envelope("release") } },
  ]);
  const response = JSON.stringify([
    { jsonrpc: "2.0", id: "b", result: { error: "HostError: Error(Contract, #3)" } },
    { jsonrpc: "2.0", id: "a", result: { transactionData: "AAAA" } },
  ]);
  const failures = inspectFailures(body, response);
  assert.deepEqual(
    failures.map((failure) => failure.action),
    ["release"],
  );
});

test("dos fallas iguales comparten identificador y dos distintas no", () => {
  const first = describeFailure(real("contrato"), ESCROW_CASES);
  const again = describeFailure(real("contrato"), ESCROW_CASES);
  assert.equal(first.id, again.id);
  assert.notEqual(first.id, describeFailure(real("funcionInexistente")).id);
});

test("lee el tipo y el código de un texto de error", () => {
  assert.deepEqual(parseErrorText("HostError: Error(Contract, #21)"), { type: "Contract", code: 21 });
  assert.deepEqual(parseErrorText("x Error(WasmVm, InvalidAction) y"), { type: "WasmVm", code: "InvalidAction" });
  assert.equal(parseErrorText("sin error"), undefined);
});
