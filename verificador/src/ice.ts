// Cálculo del índice de confianza de la evidencia (ICE).
//
//   odds = Π_familias limitar( Π_señales LR , 1/20 , 20 )
//   ICE  = odds / (1 + odds)
//
// Usa aritmética exacta de fracciones: el resultado es reproducible.

import {
  FAMILY_MAX,
  FAMILY_MIN,
  LEVELS,
  SIGNALS,
  type Family,
  type Outcome,
  type Ratio,
} from "./rules.ts";

export const BPS = 10_000;

/** Resultado de cada señal, por su ID. */
export type Outcomes = Readonly<Record<string, Outcome>>;

export interface Ice {
  /** ICE en puntos básicos, redondeado hacia abajo. */
  readonly bps: number;
  /** Odds como fracción exacta [numerador, denominador]. */
  readonly odds: readonly [string, string];
}

function multiply(a: Ratio, b: Ratio): Ratio {
  return [a[0] * b[0], a[1] * b[1]];
}

function lessThan(a: Ratio, b: Ratio): boolean {
  return a[0] * b[1] < b[0] * a[1];
}

function clamp(value: Ratio, min: Ratio, max: Ratio): Ratio {
  if (lessThan(value, min)) return min;
  if (lessThan(max, value)) return max;
  return value;
}

function gcd(a: bigint, b: bigint): bigint {
  while (b !== 0n) [a, b] = [b, a % b];
  return a;
}

/**
 * Combina razones de verosimilitud agrupadas por familia: multiplica las de
 * cada familia, limita ese producto y multiplica los resultados.
 */
export function combineRatios(items: Iterable<{ readonly family: string; readonly ratio: Ratio }>): Ice {
  const byFamily = new Map<string, Ratio>();
  for (const { family, ratio } of items) {
    byFamily.set(family, multiply(byFamily.get(family) ?? [1n, 1n], ratio));
  }

  let odds: Ratio = [1n, 1n];
  for (const product of byFamily.values()) {
    odds = multiply(odds, clamp(product, FAMILY_MIN, FAMILY_MAX));
  }

  const divisor = gcd(odds[0], odds[1]);
  const [num, den] = [odds[0] / divisor, odds[1] / divisor];
  const bps = Number((num * BigInt(BPS)) / (num + den));
  return { bps, odds: [num.toString(), den.toString()] };
}

/**
 * Calcula el ICE a partir del resultado de todas las señales de la tabla.
 * Lanza un error si falta una señal o si su resultado no está permitido.
 */
export function computeIce(outcomes: Outcomes): Ice {
  const items: { family: Family; ratio: Ratio }[] = [];

  for (const signal of SIGNALS) {
    const outcome = outcomes[signal.id];
    if (outcome === undefined) {
      throw new Error(`Falta el resultado de la señal ${signal.id}`);
    }
    const ratio = signal[outcome];
    if (ratio === null) {
      throw new Error(`La señal ${signal.id} no admite el resultado "${outcome}"`);
    }
    items.push({ family: signal.family, ratio });
  }
  return combineRatios(items);
}

/**
 * Nivel de riesgo más alto que la evidencia alcanza, o 0 si no alcanza
 * ninguno.
 */
export function maxLevel(iceBps: number, hasValidCapture: boolean): number {
  let reached = 0;
  for (const level of LEVELS) {
    if (iceBps >= level.minIceBps && (hasValidCapture || !level.captureRequired)) {
      reached = level.id;
    }
  }
  return reached;
}

/** Fianza del emisor: `max(minBond, k × (1 − ICE) × amount)`. Igual que el contrato. */
export function bondFor(iceBps: number, amount: bigint, k: number, minBond: bigint): bigint {
  const proportional = (BigInt(k) * BigInt(BPS - iceBps) * amount) / BigInt(BPS);
  return proportional > minBond ? proportional : minBond;
}
