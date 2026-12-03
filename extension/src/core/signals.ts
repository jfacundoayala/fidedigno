// Tabla de señales de un contrato (`contratos v0.1`) y cálculo del índice.
//
// Usa la misma fórmula que el índice de confianza de la evidencia: cada
// señal aporta una razón de verosimilitud, las señales se agrupan en familias
// y el producto de cada familia se limita entre 1/20 y 20.
//
// Los valores son iniciales y no están calibrados con datos reales.

import { combineRatios } from "../../../verificador/src/ice.ts";
import type { Outcome, Ratio } from "../../../verificador/src/rules.ts";

export const CONTRACT_RULES_VERSION = 1;

export const LEDGERS_PER_DAY = 17_280;

export type ContractFamily = "availability" | "code" | "usage";

export interface ContractSignalRule {
  readonly id: string;
  readonly family: ContractFamily;
  readonly description: string;
  readonly favor: Ratio;
  readonly absent: Ratio;
  readonly against: Ratio;
}

export const CONTRACT_SIGNALS: readonly ContractSignalRule[] = [
  {
    id: "C-TT-01",
    family: "availability",
    description: "Tiempo de vida (TTL) de la instancia y del código del contrato",
    favor: [2n, 1n],
    absent: [8n, 10n],
    against: [6n, 10n],
  },
  {
    id: "C-BV-01",
    family: "code",
    description: "Build verificado contra el código fuente",
    favor: [4n, 1n],
    absent: [6n, 10n],
    against: [6n, 10n],
  },
  {
    id: "C-UP-01",
    family: "code",
    description: "Quién puede cambiar el código del contrato",
    favor: [15n, 10n],
    absent: [1n, 1n],
    against: [5n, 10n],
  },
  {
    id: "C-US-01",
    family: "usage",
    description: "Uso y errores de las invocaciones",
    favor: [2n, 1n],
    absent: [9n, 10n],
    against: [3n, 10n],
  },
  {
    id: "C-AN-01",
    family: "usage",
    description: "Antigüedad del despliegue",
    favor: [15n, 10n],
    absent: [9n, 10n],
    against: [9n, 10n],
  },
];

/** Lo que se pudo leer de un contrato en la red. `undefined` es "no se pudo leer". */
export interface ContractFacts {
  /** Días hasta que se archiva lo primero que vence: la instancia o el código. */
  readonly ttlDays?: number;
  /** Cuál de los dos vence primero. */
  readonly ttlLimitedBy?: "instance" | "code";
  /** `true` si es un contrato de activo (SAC), cuyo código es parte del protocolo. */
  readonly builtIn: boolean;
  readonly buildVerified?: boolean;
  /** Nombres de las funciones de la interfaz. */
  readonly functions?: readonly string[];
  /** Dirección guardada como administrador, si se pudo leer. */
  readonly admin?: string;
  readonly invocations?: number;
  readonly errors?: number;
  readonly ageDays?: number;
}

export type Severity = "ok" | "info" | "warning" | "danger";

export interface Finding {
  readonly signal: string;
  readonly outcome: Outcome;
  readonly severity: Severity;
  readonly title: string;
  readonly detail: string;
}

export interface Score {
  /** Índice en puntos básicos (0 a 10.000). */
  readonly bps: number;
  readonly findings: readonly Finding[];
}

const TTL_LOW_DAYS = 7;
const TTL_GOOD_DAYS = 30;
const MIN_INVOCATIONS = 10;
const ERROR_RATE_HIGH = 0.2;
const ERROR_RATE_LOW = 0.05;
const MATURE_DAYS = 30;

const UPGRADE_FUNCTIONS = ["upgrade", "update_wasm", "set_wasm", "migrate"];

/** Margen de TTL, en días, por debajo del cual se avisa con urgencia. */
export { TTL_LOW_DAYS, TTL_GOOD_DAYS };

export function days(value: number): string {
  const rounded = Math.floor(value);
  return rounded === 1 ? "1 día" : `${rounded} días`;
}

function ttl(facts: ContractFacts): Omit<Finding, "signal"> {
  const which =
    facts.ttlLimitedBy === "code"
      ? " Lo que vence primero es el código, que comparten todos los contratos desplegados desde el mismo programa."
      : "";
  if (facts.ttlDays === undefined) {
    return {
      outcome: "absent",
      severity: "info",
      title: "No se pudo leer el TTL",
      detail: "La red no devolvió hasta cuándo vive la instancia del contrato.",
    };
  }
  if (facts.ttlDays < TTL_LOW_DAYS) {
    return {
      outcome: "against",
      severity: "warning",
      title: `Se archiva en ${days(facts.ttlDays)}`,
      detail: `Desde el Protocolo 23 la red restaura lo archivado dentro de la misma transacción: quien haga la próxima llamada paga la restauración, y una transacción armada sin simular falla. Conviene renovar el TTL desde el contrato.${which}`,
    };
  }
  if (facts.ttlDays < TTL_GOOD_DAYS) {
    return {
      outcome: "absent",
      severity: "info",
      title: `TTL de ${days(facts.ttlDays)}`,
      detail: `Conviene renovar el TTL desde el contrato en cada escritura, o con una tarea programada.${which}`,
    };
  }
  return {
    outcome: "favor",
    severity: "ok",
    title: `TTL de ${days(facts.ttlDays)}`,
    detail: "La instancia y el código del contrato tienen margen antes de archivarse.",
  };
}

function build(facts: ContractFacts): Omit<Finding, "signal"> {
  if (facts.builtIn) {
    return {
      outcome: "favor",
      severity: "ok",
      title: "Contrato de activo del protocolo",
      detail: "Es un contrato de activo de Stellar (SAC): su código es parte de la red.",
    };
  }
  if (facts.buildVerified) {
    return {
      outcome: "favor",
      severity: "ok",
      title: "Build verificado",
      detail: "El programa desplegado coincide con un código fuente público.",
    };
  }
  if (facts.buildVerified === undefined) {
    return {
      outcome: "absent",
      severity: "info",
      title: "Verificación del build desconocida",
      detail: "No se pudo consultar el explorador para saber si el build está verificado.",
    };
  }
  return {
    outcome: "absent",
    severity: "warning",
    title: "Build sin verificar",
    detail:
      "Nadie comprobó que el programa desplegado salga de un código público. Se resuelve compilando en GitHub Actions con una atestación del build (SEP-55).",
  };
}

function upgrade(facts: ContractFacts): Omit<Finding, "signal"> {
  if (facts.builtIn) {
    return {
      outcome: "favor",
      severity: "ok",
      title: "Código fijo",
      detail: "El código de un contrato de activo no lo cambia un administrador.",
    };
  }
  if (facts.functions === undefined) {
    return {
      outcome: "absent",
      severity: "info",
      title: "No se pudo leer la interfaz",
      detail: "No se sabe si el contrato tiene una función para cambiar su código.",
    };
  }
  const found = facts.functions.find((name) => UPGRADE_FUNCTIONS.includes(name));
  if (!found) {
    return {
      outcome: "absent",
      severity: "info",
      title: "No se encontró una función de actualización",
      detail: `Se buscó por nombre (${UPGRADE_FUNCTIONS.join(", ")}). Otra función podría cambiar el código igual.`,
    };
  }
  if (facts.admin?.startsWith("G")) {
    return {
      outcome: "against",
      severity: "warning",
      title: "Una sola cuenta puede cambiar el código",
      detail: `El contrato expone \`${found}\` y su administrador es una cuenta común. Conviene una cuenta multifirma o un plazo de espera.`,
    };
  }
  return {
    outcome: "absent",
    severity: "info",
    title: "El contrato es actualizable",
    detail: `Expone \`${found}\`. Revisá quién puede llamarla.`,
  };
}

function usage(facts: ContractFacts): Omit<Finding, "signal"> {
  const { invocations, errors } = facts;
  if (invocations === undefined || invocations < MIN_INVOCATIONS) {
    return {
      outcome: "absent",
      severity: "info",
      title: invocations ? `Poco uso: ${invocations} invocaciones` : "Sin invocaciones registradas",
      detail: "Todavía no hay uso suficiente para sacar conclusiones.",
    };
  }
  if (errors === undefined) {
    return {
      outcome: "absent",
      severity: "info",
      title: `${invocations} invocaciones`,
      detail: "No se pudo leer cuántas terminaron con error.",
    };
  }
  const rate = errors / invocations;
  const percent = `${Math.round(rate * 100)} %`;
  if (rate >= ERROR_RATE_HIGH) {
    return {
      outcome: "against",
      severity: "warning",
      title: `${percent} de las invocaciones fallan`,
      detail: `${errors} errores en ${invocations} invocaciones. Revisá qué llamadas fallan y por qué.`,
    };
  }
  if (rate <= ERROR_RATE_LOW) {
    return {
      outcome: "favor",
      severity: "ok",
      title: `${invocations} invocaciones, ${percent} con error`,
      detail: "El contrato se usa y casi todas las llamadas terminan bien.",
    };
  }
  return {
    outcome: "absent",
    severity: "info",
    title: `${invocations} invocaciones, ${percent} con error`,
    detail: "La tasa de errores es intermedia.",
  };
}

function age(facts: ContractFacts): Omit<Finding, "signal"> {
  if (facts.ageDays === undefined) {
    return {
      outcome: "absent",
      severity: "info",
      title: "Fecha de despliegue desconocida",
      detail: "No se pudo leer cuándo se desplegó el contrato.",
    };
  }
  if (facts.ageDays >= MATURE_DAYS) {
    return {
      outcome: "favor",
      severity: "ok",
      title: `Desplegado hace ${days(facts.ageDays)}`,
      detail: "El contrato lleva tiempo en la red.",
    };
  }
  return {
    outcome: "absent",
    severity: "info",
    title: facts.ageDays < 1 ? "Desplegado hoy" : `Desplegado hace ${days(facts.ageDays)}`,
    detail: "Es un despliegue reciente.",
  };
}

const EVALUATORS: Readonly<Record<string, (facts: ContractFacts) => Omit<Finding, "signal">>> = {
  "C-TT-01": ttl,
  "C-BV-01": build,
  "C-UP-01": upgrade,
  "C-US-01": usage,
  "C-AN-01": age,
};

/** Evalúa todas las señales de la tabla y calcula el índice del contrato. */
export function scoreContract(facts: ContractFacts): Score {
  const findings: Finding[] = [];
  const ratios: { family: string; ratio: Ratio }[] = [];
  for (const rule of CONTRACT_SIGNALS) {
    const evaluate = EVALUATORS[rule.id];
    if (!evaluate) throw new Error(`Falta el evaluador de la señal ${rule.id}`);
    const finding = evaluate(facts);
    findings.push({ signal: rule.id, ...finding });
    ratios.push({ family: rule.family, ratio: rule[finding.outcome] });
  }
  return { bps: combineRatios(ratios).bps, findings };
}
