// Mensajes entre las partes de la extensión.

import type { ContractReport } from "./core/analyze.ts";
import type { Observation } from "./core/footprint.ts";

/** Marca de los mensajes que el script de la página le pasa al de contenido. */
export const PAGE_MESSAGE = "fidedigno:rpc";

export type Request =
  /** Texto de la página donde buscar IDs de contrato. */
  | { readonly type: "scan"; readonly text: string }
  /** Cuerpo de una llamada JSON-RPC hecha por la página. */
  | { readonly type: "rpc"; readonly body: string; readonly response?: string }
  | { readonly type: "analyze"; readonly contractId: string };

export interface Responses {
  readonly scan: { readonly contractIds: readonly string[] };
  readonly rpc: Observation;
  readonly analyze: ContractReport;
}

/** Mensaje del botón de la extensión a la pestaña. */
export const TOGGLE_PANEL = "fidedigno:toggle";
