// Verificación de una evidencia: reglas bloqueantes, señales e ICE.
//
// Es determinista: con la misma entrada devuelve siempre el mismo resultado,
// de modo que cualquiera con acceso a los datos puede recalcularlo.

import { verifyCaptureSignature, type CaptureRecord, type Location } from "./capture.ts";
import { hammingDistance, sha256Hex } from "./hashes.ts";
import { computeIce, maxLevel, type Outcomes } from "./ice.ts";
import { RULES_VERSION, SIGNALS, type Outcome } from "./rules.ts";

/** Datos de un ledger, tal como los informa la red. */
export interface LedgerInfo {
  readonly hash: string;
  /** Momento de cierre, en segundos Unix. */
  readonly closeTime: number;
}

export interface Milestone {
  /** Ventana en la que debe haberse tomado la evidencia, en segundos Unix. */
  readonly from: number;
  readonly until: number;
  /** Lugar declarado y radio aceptado, si el hito tiene uno. */
  readonly place?: Location & { readonly radiusKm: number };
  /** Campos que la declaración debe traer completos. */
  readonly requiredFields: readonly string[];
}

export interface PreviousMilestone {
  readonly issuer: string;
  readonly anchorLedger: number;
}

export interface Evidence {
  /** Huellas calculadas por el verificador a partir del archivo recibido. */
  readonly hash: string;
  readonly perceptualHash: string;
  /** `false` si el archivo no se pudo decodificar como imagen. */
  readonly readable: boolean;
  /** Cuenta del emisor que presenta la evidencia. */
  readonly issuer: string;
  /** Registro de captura firmado. Falta si la imagen no se tomó con la página de captura. */
  readonly capture?: CaptureRecord;
  /** Resultado de validar el manifiesto C2PA con una herramienta externa, si se hizo. */
  readonly c2pa?: "valid" | "invalid";
  /** Dónde queda disponible el archivo durante el plazo de disputa. */
  readonly storageUrl?: string;
  readonly declaration: Readonly<Record<string, string>>;
}

export interface Context {
  readonly milestone: Milestone;
  readonly previous?: PreviousMilestone;
  /** Huellas perceptuales de evidencias ya usadas. */
  readonly knownPerceptualHashes: readonly string[];
  /** Cantidad máxima de bits distintos para considerar dos imágenes similares. */
  readonly similarityThreshold: number;
  /** Consulta un ledger de la red. Devuelve `undefined` si no existe. */
  readonly getLedger: (sequence: number) => Promise<LedgerInfo | undefined>;
}

export interface Rejected {
  readonly accepted: false;
  readonly rule: string;
  readonly reason: string;
}

export interface Accepted {
  readonly accepted: true;
  readonly iceBps: number;
  readonly odds: readonly [string, string];
  readonly outcomes: Outcomes;
  /** SHA-256 de las señales y la versión de reglas. Es el `signals_hash` del contrato. */
  readonly signalsHash: string;
  readonly rulesVersion: number;
  /** Nivel de riesgo más alto que alcanza, o 0 si no alcanza ninguno. */
  readonly maxLevel: number;
  readonly anchorLedger?: number;
}

export type Verification = Rejected | Accepted;

function reject(rule: string, reason: string): Rejected {
  return { accepted: false, rule, reason };
}

const EARTH_RADIUS_KM = 6371;

function distanceKm(a: Location, b: Location): number {
  const rad = (e6: number) => (e6 / 1e6) * (Math.PI / 180);
  const dLat = rad(b.latE6 - a.latE6);
  const dLon = rad(b.lonE6 - a.lonE6);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latE6)) * Math.cos(rad(b.latE6)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/** Huella de las señales: texto canónico con la versión y cada resultado, en el orden de la tabla. */
export async function signalsHash(outcomes: Outcomes): Promise<string> {
  const lines = [`fidedigno:senales:v${RULES_VERSION}`, ...SIGNALS.map((s) => `${s.id}=${outcomes[s.id]}`)];
  return sha256Hex(lines.join("\n"));
}

export async function verifyEvidence(evidence: Evidence, context: Context): Promise<Verification> {
  const { capture } = evidence;
  const { milestone } = context;

  // --- Reglas bloqueantes ---------------------------------------------------
  if (!evidence.readable) {
    return reject("LE-01", "El archivo no es una imagen legible");
  }
  for (const field of milestone.requiredFields) {
    if (!evidence.declaration[field]?.trim()) {
      return reject("CP-01", `Falta el campo obligatorio "${field}"`);
    }
  }
  if (!evidence.storageUrl?.trim()) {
    return reject("PE-01", "No se declaró dónde queda disponible el archivo");
  }
  for (const known of context.knownPerceptualHashes) {
    if (hammingDistance(evidence.perceptualHash, known) <= context.similarityThreshold) {
      return reject("OR-01", "Existe una imagen similar ya usada");
    }
  }

  let anchor: LedgerInfo | undefined;
  if (capture) {
    if (capture.issuer !== evidence.issuer) {
      return reject("AT-01", "La captura está firmada por otra cuenta");
    }
    if (capture.hash !== evidence.hash || capture.perceptualHash !== evidence.perceptualHash) {
      return reject("S-CA-01", "La captura no corresponde al archivo recibido");
    }
    if (!(await verifyCaptureSignature(capture))) {
      return reject("S-CA-01", "La firma de la captura es inválida");
    }
    anchor = await context.getLedger(capture.anchorLedger);
    if (!anchor || anchor.hash !== capture.anchorHash) {
      return reject("CO-00", "El ancla no coincide con un ledger de la red");
    }
  }

  // --- Señales ---------------------------------------------------------------
  let date: Outcome = "absent";
  if (anchor) {
    date = anchor.closeTime >= milestone.from && anchor.closeTime <= milestone.until ? "favor" : "against";
  }

  let place: Outcome = "absent";
  if (capture?.location && milestone.place) {
    place = distanceKm(capture.location, milestone.place) <= milestone.place.radiusKm ? "favor" : "against";
  }

  let consistency: Outcome = "absent";
  if (context.previous) {
    const sameIssuer = context.previous.issuer === evidence.issuer;
    const inOrder = !capture || capture.anchorLedger > context.previous.anchorLedger;
    consistency = sameIssuer && inOrder ? "favor" : "against";
  }

  let c2pa: Outcome = "absent";
  if (evidence.c2pa === "valid") c2pa = "favor";
  if (evidence.c2pa === "invalid") c2pa = "against";

  const outcomes: Outcomes = {
    "S-CA-01": capture ? "favor" : "absent",
    "S-CO-01": date,
    "S-EX-01": place,
    "S-AT-02": c2pa,
    "S-OR-02": "favor",
    "S-CS-01": consistency,
  };

  const ice = computeIce(outcomes);
  return {
    accepted: true,
    iceBps: ice.bps,
    odds: ice.odds,
    outcomes,
    signalsHash: await signalsHash(outcomes),
    rulesVersion: RULES_VERSION,
    maxLevel: maxLevel(ice.bps, capture !== undefined),
    anchorLedger: capture?.anchorLedger,
  };
}
