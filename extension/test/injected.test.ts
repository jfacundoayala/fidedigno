import assert from "node:assert/strict";
import { test } from "node:test";

import type { Failure } from "../src/core/errors.ts";
import type { PanelState } from "../src/panel.ts";
import { MAX_FAILURES, createTracker } from "../src/tracker.ts";

// El script de la página se prueba con una ventana de mentira: guarda lo que
// le avisa a la extensión y devuelve respuestas fijas.

interface Posted {
  readonly body: string;
  readonly response?: string;
}

const posted: Posted[] = [];
let nextReply = "{}";
const served: Response[] = [];

const fakeWindow = {
  location: { origin: "http://localhost:3000" },
  postMessage: (message: Posted) => void posted.push(message),
  fetch: (): Promise<Response> => {
    const response = new Response(nextReply);
    served.push(response);
    return Promise.resolve(response);
  },
};
Object.assign(globalThis, { window: fakeWindow, XMLHttpRequest: class { send(): void {} } });
await import("../src/injected.ts");

const rpc = (method: string): string => JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: {} });

async function call(method: string, reply: string): Promise<{ text: string; same: boolean }> {
  nextReply = reply;
  const response = await (fakeWindow.fetch as (url: string, init: RequestInit) => Promise<Response>)("/rpc", {
    method: "POST",
    body: rpc(method),
  });
  const same = response === served[served.length - 1];
  const text = await response.text();
  // Deja pasar las promesas con las que el script lee su copia.
  await new Promise((resolve) => setTimeout(resolve, 0));
  return { text, same };
}

for (const method of ["simulateTransaction", "sendTransaction", "getTransaction"]) {
  test(`la página recibe intacta la respuesta de ${method}`, async () => {
    const reply = JSON.stringify({ jsonrpc: "2.0", id: 1, result: { status: "FAILED", error: "x" } });
    const { text, same } = await call(method, reply);
    assert.ok(same, "la página recibe el mismo objeto que devolvió la red");
    assert.equal(text, reply, "y todavía puede leer su contenido");
  });
}

test("avisa la respuesta de una simulación y de un envío", async () => {
  for (const method of ["simulateTransaction", "sendTransaction"]) {
    posted.length = 0;
    await call(method, '{"result":{"status":"ERROR"}}');
    assert.deepEqual(
      posted.map((message) => message.response),
      ['{"result":{"status":"ERROR"}}'],
    );
  }
});

test("de las consultas repetidas de estado solo avisa la que falló", async () => {
  posted.length = 0;
  await call("getTransaction", '{"result":{"status":"NOT_FOUND"}}');
  await call("getTransaction", '{"result":{"status":"SUCCESS"}}');
  assert.equal(posted.length, 0);
  await call("getTransaction", '{"result":{"status":"FAILED"}}');
  assert.equal(posted.length, 1);
});

test("no toca las llamadas que no son al RPC", async () => {
  posted.length = 0;
  nextReply = "hola";
  const response = await (fakeWindow.fetch as (url: string, init: RequestInit) => Promise<Response>)("/api", {
    body: '{"usuario":1}',
  });
  assert.equal(await response.text(), "hola");
  assert.equal(posted.length, 0);
});

// --- Cuenta de fallas ---

const failure = (id: string): Failure => ({ id, method: "simulate", code: id, title: id, raw: id });

function tracked(): { states: PanelState[]; add: (ids: string[]) => void } {
  const states: PanelState[] = [];
  let clock = 0;
  const panel = { update: (state: PanelState) => void states.push(state), toggle: () => undefined, root: {} as HTMLElement };
  const tracker = createTracker(panel, () => Promise.reject(new Error("no se usa")), () => ++clock);
  return { states, add: (ids) => tracker.addFailures(ids.map(failure)) };
}

test("las fallas repetidas se cuentan y la más reciente va primero", () => {
  const { states, add } = tracked();
  add(["a"]);
  add(["b"]);
  add(["a"]);
  const last = states[states.length - 1];
  assert.deepEqual(
    last?.failures.map((seen) => [seen.failure.id, seen.count]),
    [
      ["a", 2],
      ["b", 1],
    ],
  );
});

test("se guardan solo las últimas fallas", () => {
  const { states, add } = tracked();
  add(Array.from({ length: MAX_FAILURES + 3 }, (_, index) => `f${index}`));
  const last = states[states.length - 1];
  assert.equal(last?.failures.length, MAX_FAILURES);
  assert.equal(last?.failures[0]?.failure.id, `f${MAX_FAILURES + 2}`);
  assert.ok(!last?.failures.some((seen) => seen.failure.id === "f0"));
});
