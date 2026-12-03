// Lleva la cuenta de los contratos vistos en una página y mantiene el panel
// al día. No depende de las APIs de la extensión: recibe cómo analizar.

import type { ContractReport } from "./core/analyze.ts";
import type { Failure } from "./core/errors.ts";
import type { Finding } from "./core/signals.ts";
import type { Panel } from "./panel.ts";

/** Máximo de contratos que se analizan por página. */
const MAX_CONTRACTS = 12;

/** Máximo de fallas distintas que se guardan por página. */
export const MAX_FAILURES = 10;

/** Una falla y las veces que se repitió. */
export interface SeenFailure {
  readonly failure: Failure;
  readonly count: number;
  /** Momento de la última vez, en milisegundos. */
  readonly at: number;
}

export interface Tracker {
  /** Registra contratos vistos en la página. Analiza solo los nuevos. */
  addContracts(ids: readonly string[]): void;
  addTransactionFindings(findings: readonly Finding[]): void;
  /** Registra fallas. Las repetidas se cuentan en vez de sumarse. */
  addFailures(failures: readonly Failure[]): void;
}

export function createTracker(
  panel: Panel,
  analyze: (id: string) => Promise<ContractReport>,
  now: () => number = Date.now,
): Tracker {
  const reports = new Map<string, ContractReport | undefined>();
  const transactionFindings = new Map<string, Finding>();
  const failures = new Map<string, SeenFailure>();

  const render = (): void => {
    const done = [...reports.values()].filter((report) => report !== undefined);
    panel.update({
      reports: done,
      transactionFindings: [...transactionFindings.values()],
      // La más reciente primero.
      failures: [...failures.values()].reverse(),
      pending: reports.size - done.length,
    });
  };

  return {
    addContracts(ids) {
      for (const id of ids) {
        if (reports.has(id) || reports.size >= MAX_CONTRACTS) continue;
        reports.set(id, undefined);
        void analyze(id).then(
          (report) => {
            reports.set(id, report);
            render();
          },
          () => {
            reports.delete(id);
            render();
          },
        );
      }
      render();
    },
    addTransactionFindings(findings) {
      for (const finding of findings) transactionFindings.set(finding.signal, finding);
      render();
    },
    addFailures(added) {
      if (!added.length) return;
      for (const failure of added) {
        const count = (failures.get(failure.id)?.count ?? 0) + 1;
        // Se vuelve a insertar para que quede última, que es la más reciente.
        failures.delete(failure.id);
        failures.set(failure.id, { failure, count, at: now() });
      }
      for (const id of [...failures.keys()].slice(0, Math.max(0, failures.size - MAX_FAILURES))) failures.delete(id);
      render();
    },
  };
}
