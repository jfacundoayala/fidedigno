// Panel flotante con el informe de los contratos de la página.
//
// Se dibuja dentro de un shadow DOM para no mezclar estilos con la página.

import type { ContractReport } from "./core/analyze.ts";
import type { Finding, Severity } from "./core/signals.ts";
import type { SeenFailure } from "./tracker.ts";

export interface PanelState {
  readonly reports: readonly ContractReport[];
  /** Avisos sobre transacciones enviadas por la página. */
  readonly transactionFindings: readonly Finding[];
  /** Fallas de las llamadas de la página, la más reciente primero. */
  readonly failures: readonly SeenFailure[];
  /** Cantidad de contratos que todavía se están analizando. */
  readonly pending: number;
}

export interface Panel {
  update(state: PanelState): void;
  toggle(): void;
  /** Raíz del panel, para pruebas. */
  readonly root: HTMLElement;
}

const STYLE = `
:host { all: initial; }
* { box-sizing: border-box; }
.root {
  --bg: #11151c; --card: #1a2029; --line: #2b3340; --text: #eef1f6; --muted: #9aa5b5;
  --ok: #3ddc97; --info: #7aa2ff; --warning: #ffb547; --danger: #ff6b6b;
  position: fixed; right: 16px; bottom: 16px; z-index: 2147483647;
  font: 14px/1.45 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: var(--text);
}
@media (prefers-color-scheme: light) {
  .root {
    --bg: #ffffff; --card: #f5f7fa; --line: #dde2ea; --text: #151a22; --muted: #5d6877;
    --ok: #0f8a55; --info: #2457d6; --warning: #b26a00; --danger: #c62828;
  }
}
button { font: inherit; color: inherit; cursor: pointer; }
button:focus-visible, a:focus-visible { outline: 2px solid var(--info); outline-offset: 2px; }
.pill {
  display: flex; align-items: center; gap: 10px; margin-left: auto;
  padding: 8px 14px 8px 8px; border-radius: 999px; border: 1px solid var(--line);
  background: var(--bg); box-shadow: 0 8px 28px rgba(0, 0, 0, 0.28);
}
.pill strong { font-weight: 650; letter-spacing: -0.01em; }
.pill small { color: var(--muted); font-size: 12px; }
.gauge { --value: 0; --color: var(--muted); width: 34px; height: 34px; border-radius: 50%;
  display: grid; place-items: center; font-size: 11px; font-weight: 700;
  background: radial-gradient(closest-side, var(--bg) 72%, transparent 73%),
    conic-gradient(var(--color) calc(var(--value) * 1%), var(--line) 0);
}
.gauge.large { width: 52px; height: 52px; font-size: 14px; flex: none; }
.card {
  width: min(380px, calc(100vw - 32px)); max-height: min(560px, calc(100vh - 96px)); overflow: auto;
  margin-bottom: 10px; border-radius: 16px; border: 1px solid var(--line); background: var(--bg);
  box-shadow: 0 18px 48px rgba(0, 0, 0, 0.36);
}
.card[hidden] { display: none; }
header { display: flex; justify-content: space-between; align-items: baseline; padding: 14px 16px 6px; }
header h1 { margin: 0; font-size: 16px; letter-spacing: -0.01em; }
header span { color: var(--muted); font-size: 12px; }
.empty { padding: 6px 16px 16px; color: var(--muted); }
article { margin: 10px 12px; padding: 12px; border-radius: 12px; background: var(--card); border: 1px solid var(--line); }
.top { display: flex; gap: 12px; align-items: center; }
.id { font-family: ui-monospace, "Cascadia Code", Consolas, monospace; font-size: 13px; }
.meta { color: var(--muted); font-size: 12px; }
.meta a { color: var(--info); text-decoration: none; }
.meta a:hover { text-decoration: underline; }
ul { list-style: none; margin: 10px 0 0; padding: 0; }
li { display: grid; grid-template-columns: 10px 1fr; gap: 8px; padding: 6px 0; border-top: 1px solid var(--line); }
li::before { content: ""; width: 8px; height: 8px; margin-top: 6px; border-radius: 50%; background: var(--dot); }
li.ok { --dot: var(--ok); } li.info { --dot: var(--info); }
li.warning { --dot: var(--warning); } li.danger { --dot: var(--danger); }
li b { font-weight: 600; }
li p { margin: 2px 0 0; color: var(--muted); font-size: 12.5px; }
code { font-family: ui-monospace, Consolas, monospace; font-size: 12px; }
footer { padding: 4px 16px 14px; color: var(--muted); font-size: 11.5px; }
.failure { border-left: 3px solid var(--danger); }
.failure .where { display: flex; justify-content: space-between; gap: 8px; color: var(--muted); font-size: 12px; }
.failure h2 { margin: 4px 0 2px; font-size: 15px; font-weight: 650; letter-spacing: -0.01em; }
.failure p { margin: 4px 0 0; font-size: 12.5px; }
.failure p.muted { color: var(--muted); }
.failure .fix b { font-weight: 600; }
.count { padding: 0 6px; border-radius: 999px; background: var(--line); font-size: 11px; }
details { margin-top: 8px; font-size: 12px; }
summary { color: var(--info); cursor: pointer; }
pre { margin: 6px 0; padding: 8px; max-height: 140px; overflow: auto; border-radius: 8px; background: var(--bg);
  border: 1px solid var(--line); font: 11.5px/1.4 ui-monospace, Consolas, monospace; white-space: pre-wrap; word-break: break-all; }
.copy { padding: 3px 10px; border-radius: 8px; border: 1px solid var(--line); background: var(--bg); font-size: 12px; }
`;

const RANK: Readonly<Record<Severity, number>> = { danger: 0, warning: 1, info: 2, ok: 3 };

function colorFor(bps: number | undefined): string {
  if (bps === undefined) return "var(--danger)";
  if (bps >= 8000) return "var(--ok)";
  if (bps >= 5000) return "var(--warning)";
  return "var(--danger)";
}

function node<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function gauge(bps: number | undefined, large = false): HTMLElement {
  const element = node("div", large ? "gauge large" : "gauge", bps === undefined ? "–" : String(Math.round(bps / 100)));
  element.style.setProperty("--value", String((bps ?? 0) / 100));
  element.style.setProperty("--color", colorFor(bps));
  return element;
}

/** Texto con `código` entre acentos graves convertido en elementos <code>. */
function richText(text: string): Node[] {
  return text.split("`").map((part, index) => (index % 2 ? node("code", undefined, part) : document.createTextNode(part)));
}

function findingItem(finding: Finding): HTMLElement {
  const item = node("li", finding.severity);
  const body = node("div");
  const title = node("b");
  title.append(...richText(finding.title));
  body.append(title);
  const detail = node("p");
  detail.append(...richText(finding.detail));
  body.append(detail);
  item.append(body);
  return item;
}

function findingList(findings: readonly Finding[]): HTMLElement {
  const list = node("ul");
  const sorted = [...findings].sort((a, b) => RANK[a.severity] - RANK[b.severity]);
  list.append(...sorted.map(findingItem));
  return list;
}

function reportCard(report: ContractReport): HTMLElement {
  const article = node("article");
  const top = node("div", "top");
  const text = node("div");
  text.append(node("div", "id", `${report.contractId.slice(0, 6)}…${report.contractId.slice(-6)}`));
  const meta = node("div", "meta");
  if (report.network && report.explorerUrl) {
    meta.append(`${report.network === "mainnet" ? "Mainnet" : "Testnet"} · `);
    const link = node("a", undefined, "ver en el explorador");
    link.href = report.explorerUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    meta.append(link);
  } else {
    meta.textContent = "No encontrado";
  }
  text.append(meta);
  top.append(gauge(report.bps, true), text);
  article.append(top, findingList(report.findings));
  return article;
}

const METHOD: Readonly<Record<SeenFailure["failure"]["method"], string>> = {
  simulate: "al simular",
  send: "al enviar",
  execute: "al ejecutarse",
};

const shortId = (id: string): string => `${id.slice(0, 4)}…${id.slice(-4)}`;

/** Tarjeta de una falla. Todo lo que viene de la red entra como texto. */
function failureCard(seen: SeenFailure, openRaw: Set<string>): HTMLElement {
  const { failure } = seen;
  const article = node("article", "failure");

  const where = node("div", "where");
  const place = node("span");
  if (failure.action) place.append(node("code", undefined, failure.action), " · ");
  if (failure.contractId) place.append(node("code", undefined, shortId(failure.contractId)), " · ");
  place.append(METHOD[failure.method]);
  const when = node("span", undefined, new Date(seen.at).toLocaleTimeString());
  if (seen.count > 1) when.prepend(node("span", "count", `×${seen.count}`), " ");
  where.append(place, when);

  const title = node("h2");
  title.append(...richText(failure.title));
  article.append(where, title, node("p", "muted", failure.code));

  if (failure.explanation) article.append(node("p", undefined, failure.explanation));
  if (failure.hostMessage) article.append(node("p", "muted", `Mensaje de la red: ${failure.hostMessage}`));
  if (failure.fix) {
    const fix = node("p", "fix");
    fix.append(node("b", undefined, "Qué hacer: "), ...richText(failure.fix));
    article.append(fix);
  }

  const details = node("details");
  // El panel se vuelve a dibujar con cada novedad: se conserva lo que el dev abrió.
  details.open = openRaw.has(failure.id);
  details.addEventListener("toggle", () => {
    if (details.open) openRaw.add(failure.id);
    else openRaw.delete(failure.id);
  });
  const copy = node("button", "copy", "Copiar");
  copy.type = "button";
  copy.addEventListener("click", () => {
    void navigator.clipboard?.writeText(failure.raw).then(
      () => (copy.textContent = "Copiado"),
      () => (copy.textContent = "No se pudo copiar"),
    );
  });
  details.append(node("summary", undefined, "Ver el error original"), node("pre", undefined, failure.raw), copy);
  article.append(details);
  return article;
}

/** Crea el panel y lo agrega a la página. */
export function createPanel(): Panel {
  // Un div común y una raíz cerrada: la página no puede redefinir el elemento ni leer el panel.
  const host = document.createElement("div");
  host.dataset.fidedigno = "";
  const shadow = host.attachShadow({ mode: "closed" });
  const style = document.createElement("style");
  style.textContent = STYLE;

  const root = node("div", "root");
  const card = node("div", "card");
  card.hidden = true;
  card.setAttribute("role", "region");
  card.setAttribute("aria-label", "Informe de Fidedigno");
  const pill = node("button", "pill");
  pill.type = "button";
  pill.setAttribute("aria-expanded", "false");
  root.append(card, pill);
  shadow.append(style, root);

  const toggle = (): void => {
    card.hidden = !card.hidden;
    pill.setAttribute("aria-expanded", String(!card.hidden));
  };
  pill.addEventListener("click", toggle);

  let attached = false;
  /** La primera falla abre el panel sola. Después manda lo que elija el dev. */
  let openedForFailure = false;
  const openRaw = new Set<string>();

  return {
    root,
    toggle,
    update(state) {
      const total = state.reports.length + state.pending;
      if (total === 0 && state.transactionFindings.length === 0 && state.failures.length === 0) return;
      if (!attached) {
        document.documentElement.append(host);
        attached = true;
      }

      const scored = state.reports.filter((report) => report.bps !== undefined);
      const missing = state.reports.some((report) => report.bps === undefined);
      const worst = scored.length ? Math.min(...scored.map((report) => report.bps ?? 0)) : undefined;
      const warnings =
        [state.transactionFindings, ...state.reports.map((report) => report.findings)]
          .flat()
          .filter((finding) => finding.severity === "warning" || finding.severity === "danger").length;

      const label = node("span");
      label.append(node("strong", undefined, "Fidedigno"));
      label.append(document.createElement("br"));
      const summary =
        state.pending > 0
          ? "Analizando…"
          : `${total} ${total === 1 ? "contrato" : "contratos"} · ${warnings} ${warnings === 1 ? "aviso" : "avisos"}`;
      const failed = state.failures.length;
      label.append(node("small", undefined, failed ? `${summary} · ${failed} ${failed === 1 ? "falla" : "fallas"}` : summary));
      pill.replaceChildren(gauge(missing ? undefined : worst), label);

      const sections: HTMLElement[] = [];
      if (failed) {
        const failuresHeader = node("header");
        failuresHeader.append(node("h1", undefined, "Fallas"), node("span", undefined, "la más reciente primero"));
        sections.push(failuresHeader, ...state.failures.map((seen) => failureCard(seen, openRaw)));
        if (!openedForFailure) {
          openedForFailure = true;
          if (card.hidden) toggle();
        }
      }
      const header = node("header");
      header.append(node("h1", undefined, "Contratos de esta página"), node("span", undefined, "índice de 0 a 100"));
      sections.push(header);
      if (state.transactionFindings.length) {
        const article = node("article");
        article.append(node("div", "id", "Acciones de la página"), findingList(state.transactionFindings));
        sections.push(article);
      }
      const ordered = [...state.reports].sort((a, b) => (a.bps ?? -1) - (b.bps ?? -1));
      sections.push(...ordered.map(reportCard));
      if (state.pending > 0) sections.push(node("div", "empty", "Leyendo datos de la red…"));
      sections.push(
        node("footer", undefined, "El índice estima confianza con datos públicos de la red. No reemplaza una auditoría."),
      );
      card.replaceChildren(...sections);
    },
  };
}
