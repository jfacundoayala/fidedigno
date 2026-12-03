// Servicio de fondo: consulta la red y decodifica transacciones. Las páginas
// no pueden hacerlo por su cuenta sin toparse con sus propias restricciones.

import { analyzeContract, type ContractReport } from "./core/analyze.ts";
import { findContractIds } from "./core/detect.ts";
import { observeRpc, type ContractLookup } from "./core/footprint.ts";
import { TOGGLE_PANEL, type Request } from "./messages.ts";

const CACHE_MS = 5 * 60 * 1000;
const cache = new Map<string, { readonly at: number; readonly report: Promise<ContractReport> }>();

function analyzeCached(contractId: string): Promise<ContractReport> {
  const now = Date.now();
  for (const [id, entry] of cache) if (now - entry.at >= CACHE_MS) cache.delete(id);
  const hit = cache.get(contractId);
  if (hit) return hit.report;
  const report = analyzeContract(contractId);
  cache.set(contractId, { at: now, report });
  // Un informe sin red es un fallo de consulta o un ID que no existe: no se guarda.
  const forget = (): boolean => cache.delete(contractId);
  report.then((value) => value.network ?? forget(), forget);
  return report;
}

const lookup: ContractLookup = {
  networkOf: (contractId) => analyzeCached(contractId).then((report) => report.network),
  errorCasesOf: (contractId) => analyzeCached(contractId).then((report) => report.errorCases),
};

async function handle(request: Request): Promise<unknown> {
  switch (request.type) {
    case "scan":
      return { contractIds: findContractIds(request.text) };
    case "rpc":
      return observeRpc(request.body, request.response, lookup);
    case "analyze":
      return analyzeCached(request.contractId);
  }
}

chrome.runtime.onMessage.addListener((request: Request, _sender, sendResponse) => {
  handle(request).then(sendResponse, () => sendResponse(undefined));
  return true; // la respuesta llega de forma asíncrona
});

// La extensión corre sola en localhost. En cualquier otro sitio se activa
// recién cuando el usuario toca el botón y acepta el permiso para ese sitio.
const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

async function onAction(tab: chrome.tabs.Tab): Promise<void> {
  if (tab.id === undefined || !tab.url) return;
  const { origin, protocol } = new URL(tab.url);
  if (protocol !== "http:" && protocol !== "https:") return;

  if (!LOCAL.test(origin)) {
    const matches = [`${origin}/*`];
    // Tiene que ser lo primero: el navegador solo muestra el pedido justo después del clic.
    if (!(await chrome.permissions.request({ origins: matches }))) return;
    const ids = [`${origin}#page`, `${origin}#content`] as const;
    const registered = await chrome.scripting.getRegisteredContentScripts({ ids: [...ids] });
    if (registered.length < ids.length) {
      if (registered.length) await chrome.scripting.unregisterContentScripts({ ids: registered.map((item) => item.id) });
      await chrome.scripting.registerContentScripts([
        { id: ids[0], matches, js: ["injected.js"], runAt: "document_start", world: "MAIN" },
        { id: ids[1], matches, js: ["content.js"], runAt: "document_idle" },
      ]);
      await chrome.tabs.reload(tab.id);
      return;
    }
  }
  await chrome.tabs.sendMessage(tab.id, { type: TOGGLE_PANEL }).catch(() => undefined);
}

chrome.action.onClicked.addListener((tab) => {
  void onAction(tab).catch(() => undefined);
});
