// Tabla de reglas v0.1.
//
// Cada señal tiene una razón de verosimilitud (LR) por resultado: cuánto más
// probable es ese resultado en evidencia auténtica que en evidencia falsa.
// Los valores son iniciales y no están calibrados con datos reales.
//
// Los LR se guardan como fracciones de enteros para que el cálculo sea exacto
// y dé el mismo resultado en cualquier máquina.

export const RULES_VERSION = 1;

/** Fracción [numerador, denominador]. */
export type Ratio = readonly [bigint, bigint];

export type Outcome = "favor" | "absent" | "against";

export type Family = "capture" | "content" | "context";

export interface SignalRule {
  readonly id: string;
  readonly family: Family;
  readonly description: string;
  readonly favor: Ratio;
  /** `null` cuando la señal no puede faltar. */
  readonly absent: Ratio | null;
  /** `null` cuando un resultado en contra es bloqueante y no llega al cálculo. */
  readonly against: Ratio | null;
}

export const SIGNALS: readonly SignalRule[] = [
  {
    id: "S-CA-01",
    family: "capture",
    description: "Captura firmada con ancla válida",
    favor: [8n, 1n],
    absent: [7n, 10n],
    against: null,
  },
  {
    id: "S-CO-01",
    family: "capture",
    description: "Fecha del ancla dentro de la ventana del hito",
    favor: [3n, 1n],
    absent: [8n, 10n],
    against: [1n, 10n],
  },
  {
    id: "S-EX-01",
    family: "capture",
    description: "Ubicación cerca del lugar declarado",
    favor: [3n, 1n],
    absent: [9n, 10n],
    against: [15n, 100n],
  },
  {
    id: "S-AT-02",
    family: "capture",
    description: "Manifiesto C2PA válido",
    favor: [5n, 1n],
    absent: [1n, 1n],
    against: [1n, 10n],
  },
  {
    id: "S-OR-02",
    family: "content",
    description: "Sin imágenes similares anteriores",
    favor: [15n, 10n],
    absent: null,
    against: null,
  },
  {
    id: "S-CS-01",
    family: "context",
    description: "Coherencia con el hito anterior del contrato",
    favor: [15n, 10n],
    absent: [1n, 1n],
    against: [2n, 10n],
  },
];

/** Límites del producto de cada familia. */
export const FAMILY_MIN: Ratio = [1n, 20n];
export const FAMILY_MAX: Ratio = [20n, 1n];

export interface Level {
  readonly id: number;
  readonly name: string;
  readonly minIceBps: number;
  readonly captureRequired: boolean;
}

/** Niveles de riesgo, de menor a mayor exigencia. */
export const LEVELS: readonly Level[] = [
  { id: 1, name: "bajo", minIceBps: 5_000, captureRequired: false },
  { id: 2, name: "medio", minIceBps: 8_000, captureRequired: true },
  { id: 3, name: "alto", minIceBps: 9_500, captureRequired: true },
];
