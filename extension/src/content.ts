// Script de contenido: busca contratos en la página, escucha las llamadas al
// RPC que le pasa el script de la página y muestra el panel.

import { PAGE_MESSAGE, TOGGLE_PANEL, type Request, type Responses } from "./messages.ts";
import { createPanel } from "./panel.ts";
import { candidateText } from "./scan.ts";
import { createTracker } from "./tracker.ts";

function ask<T extends Request["type"]>(request: Extract<Request, { type: T }>): Promise<Responses[T] | undefined> {
  return chrome.runtime.sendMessage(request).catch(() => undefined) as Promise<Responses[T] | undefined>;
}

const panel = createPanel();
const tracker = createTracker(panel, async (contractId) => {
  const report = await ask({ type: "analyze", contractId });
  if (!report) throw new Error("Sin respuesta del servicio de fondo");
  return report;
});

let lastText = "";

async function scan(): Promise<void> {
  const text = candidateText(document);
  if (!text || text === lastText) return;
  lastText = text;
  const found = await ask({ type: "scan", text });
  if (found) tracker.addContracts(found.contractIds);
}

// Se vuelve a mirar la página cuando cambia, pero como mucho una vez cada 3 segundos.
let timer: ReturnType<typeof setTimeout> | undefined;
new MutationObserver(() => {
  timer ??= setTimeout(() => {
    timer = undefined;
    void scan();
  }, 3000);
}).observe(document.documentElement, { childList: true, subtree: true });
void scan();

/** Límites para lo que llega desde la página, que no es de confianza. */
const MAX_MESSAGE = 200_000;
const MAX_PER_WINDOW = 20;
const WINDOW_MS = 10_000;
let windowStart = 0;
let windowCount = 0;

function allowed(): boolean {
  const now = Date.now();
  if (now - windowStart > WINDOW_MS) {
    windowStart = now;
    windowCount = 0;
  }
  windowCount += 1;
  return windowCount <= MAX_PER_WINDOW;
}

window.addEventListener("message", (event) => {
  const data = event.data as { source?: unknown; body?: unknown; response?: unknown } | null;
  if (event.source !== window || data?.source !== PAGE_MESSAGE || typeof data.body !== "string") return;
  const response =
    typeof data.response === "string" && data.response.length <= MAX_MESSAGE ? data.response : undefined;
  if (data.body.length > MAX_MESSAGE || !allowed()) return;
  void ask({ type: "rpc", body: data.body, response }).then((observation) => {
    if (!observation) return;
    tracker.addContracts(observation.contractIds);
    tracker.addTransactionFindings(observation.findings);
    tracker.addFailures(observation.failures);
  });
});

chrome.runtime.onMessage.addListener((message: { type?: unknown }) => {
  if (message.type === TOGGLE_PANEL) panel.toggle();
});
