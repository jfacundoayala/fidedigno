// Script que corre dentro de la página. Observa las llamadas JSON-RPC que
// hace la dApp y le pasa una copia al script de contenido.
//
// No modifica las llamadas ni sus respuestas.

import { PAGE_MESSAGE } from "./messages.ts";

const MAX_BODY = 200_000;

function isRpc(body: unknown): body is string {
  return typeof body === "string" && body.length <= MAX_BODY && body.includes('"jsonrpc"');
}

function report(body: string, response?: string): void {
  const reply = response !== undefined && response.length <= MAX_BODY ? response : undefined;
  // Un documento sin origen propio ("null") no acepta su origen como destino.
  const target = window.location.origin === "null" ? "*" : window.location.origin;
  window.postMessage({ source: PAGE_MESSAGE, body, response: reply }, target);
}

/** Métodos cuya respuesta hace falta: traen la huella o el motivo de una falla. */
const WITH_REPLY = ['"simulateTransaction"', '"sendTransaction"', '"getTransaction"'];
const needsReply = (body: string): boolean => WITH_REPLY.some((method) => body.includes(method));

/** La página consulta `getTransaction` muchas veces seguidas: solo interesa la que falló. */
const onlyPolling = (body: string): boolean =>
  body.includes('"getTransaction"') && !body.includes('"simulateTransaction"') && !body.includes('"sendTransaction"');

function settle(body: string, response?: string): void {
  if (onlyPolling(body) && !response?.includes('"FAILED"')) return;
  report(body, response);
}

const originalFetch = window.fetch;
window.fetch = function (input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const result = originalFetch.call(this, input, init);
  try {
    const body = init?.body;
    if (isRpc(body)) {
      if (needsReply(body)) {
        // Se lee una copia: la página recibe su respuesta intacta.
        void result
          .then((response) => response.clone().text())
          .then(
            (text) => settle(body, text),
            () => settle(body),
          );
      } else {
        report(body);
      }
    }
  } catch {
    // Observar nunca tiene que romper la llamada de la página.
  }
  return result;
};

const originalSend = XMLHttpRequest.prototype.send;
XMLHttpRequest.prototype.send = function (body?: Document | XMLHttpRequestBodyInit | null): void {
  try {
    if (isRpc(body)) {
      if (needsReply(body)) {
        this.addEventListener("loadend", () => {
          let text: string | undefined;
          try {
            text = typeof this.responseText === "string" ? this.responseText : undefined;
          } catch {
            // La respuesta no es texto: se informa solo la llamada.
          }
          settle(body, text);
        });
      } else {
        report(body);
      }
    }
  } catch {
    // Ídem.
  }
  originalSend.call(this, body);
};
