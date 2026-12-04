// Qué muestra la bóveda y de quién es el turno, según el estado de la garantía.
// Solo TypeScript borrable y sin DOM, para probarlo con `node --test`.

import type { ExtraFlujo, GarantiaFlujo } from "./flujo.ts";

export interface GarantiaVista extends GarantiaFlujo {
  pagado_dueno: bigint;
  devuelto_inquilino: bigint;
}

export type Fase =
  | "vacia" // todavía no se depositó
  | "guardada" // el dinero está dentro, el alquiler sigue
  | "en-salida" // corre el plazo de reclamo
  | "reclamo" // el propietario reclamó
  | "disputa" // lo decide el árbitro
  | "devuelta" // volvió completa al inquilino
  | "dividida" // se repartió entre las dos partes (o todo al propietario)
  | "cancelada";

export interface VistaBoveda {
  fase: Fase;
  /** Cuánto de la garantía hay dentro, en puntos base (0 a 10000). */
  llenadoBp: number;
  /** Al cerrarse: qué parte volvió al inquilino y cuál se pagó al propietario (puntos base). */
  inquilinoBp: number;
  duenoBp: number;
  /** Exact amounts each party received, in contract units (0n until it closes). */
  inquilinoMonto: bigint;
  duenoMonto: bigint;
  /** La puerta está abierta (la garantía ya se cerró). */
  abierta: boolean;
}

const BP = 10_000n;

function bp(parte: bigint, total: bigint): number {
  if (total <= 0n || parte <= 0n) return 0;
  const v = (parte * BP) / total;
  return Number(v > BP ? BP : v);
}

export function vistaBoveda(g: GarantiaVista): VistaBoveda {
  const tag = g.estado.tag;
  const monto = g.terminos.monto;
  const base = { llenadoBp: 0, inquilinoBp: 0, duenoBp: 0, inquilinoMonto: 0n, duenoMonto: 0n, abierta: false };
  switch (tag) {
    case "Creada":
      return { ...base, fase: "vacia" };
    case "Cancelada":
      return { ...base, fase: "cancelada", abierta: true };
    case "Activa":
      return { ...base, fase: "guardada", llenadoBp: bp(g.saldo, monto) };
    case "EnSalida":
      return { ...base, fase: "en-salida", llenadoBp: bp(g.saldo, monto) };
    case "Reclamada":
      return { ...base, fase: "reclamo", llenadoBp: bp(g.saldo, monto) };
    case "EnDisputa":
      return { ...base, fase: "disputa", llenadoBp: bp(g.saldo, monto) };
    case "Cerrada": {
      const total = g.pagado_dueno + g.devuelto_inquilino;
      const inquilinoBp = bp(g.devuelto_inquilino, total);
      const duenoBp = total > 0n ? 10_000 - inquilinoBp : 0;
      return {
        fase: g.pagado_dueno === 0n ? "devuelta" : "dividida",
        llenadoBp: 0,
        inquilinoBp,
        duenoBp,
        inquilinoMonto: g.devuelto_inquilino,
        duenoMonto: g.pagado_dueno,
        abierta: true,
      };
    }
  }
}

export type DeQuien = "propietario" | "inquilino" | "árbitro" | "cualquiera";

export interface Turno {
  /** Quién tiene que mover ficha ahora. null = nadie (alquiler en curso o garantía cerrada). */
  de: DeQuien | null;
  /** Qué tiene que hacer, en palabras simples. */
  queHacer: string;
  /** Plazo que corre, si lo hay (segundos Unix): desde, y cuánto dura. */
  plazo?: { desde: bigint; dur: bigint };
}

const DIA = 86_400n;

export function turnoDe(g: GarantiaFlujo, extra: ExtraFlujo, ahora: bigint): Turno {
  const t = g.terminos;
  switch (g.estado.tag) {
    case "Creada":
      return { de: "inquilino", queHacer: "Depositar la garantía" };
    case "Cancelada":
      return { de: null, queHacer: "Garantía cancelada" };
    case "Cerrada":
      return { de: null, queHacer: "Garantía cerrada" };
    case "Activa": {
      const s = extra.salida;
      if (!s) return { de: null, queHacer: "Alquiler en curso. Nadie tiene que hacer nada por ahora." };
      const de = s.propone === g.dueno ? "inquilino" : "propietario";
      const vig = t.plazos.respuesta > DIA ? t.plazos.respuesta : DIA;
      return {
        de,
        queHacer: "Confirmar la salida",
        plazo: s.en === undefined ? undefined : { desde: s.en, dur: vig },
      };
    }
    case "EnSalida": {
      const plazo = { desde: g.salida_en, dur: t.plazos.reclamo };
      if (ahora > g.salida_en + t.plazos.reclamo) return { de: "cualquiera", queHacer: "Devolver la garantía", plazo };
      return { de: "propietario", queHacer: "Revisar el inmueble: dar conformidad o reclamar", plazo };
    }
    case "Reclamada": {
      const plazo = { desde: g.reclamo_en, dur: t.plazos.respuesta };
      if (ahora > g.reclamo_en + t.plazos.respuesta) return { de: "cualquiera", queHacer: "Ejecutar el reclamo", plazo };
      return { de: "inquilino", queHacer: "Aceptar o disputar el reclamo", plazo };
    }
    case "EnDisputa": {
      const plazo = { desde: g.disputa_en, dur: t.plazos.arbitro };
      if (ahora > g.disputa_en + t.plazos.arbitro) return { de: "cualquiera", queHacer: "Devolver la garantía", plazo };
      return { de: "árbitro", queHacer: "Decidir la disputa", plazo };
    }
  }
}

/** "2:41" para plazos cortos, "3 d 4 h" para largos. */
export function cuentaCorta(segundos: number): string {
  if (segundos <= 0) return "0:00";
  const s = Math.floor(segundos);
  const d = Math.floor(s / 86_400);
  const h = Math.floor((s % 86_400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  if (d > 0) return `${d} d ${h} h`;
  if (h > 0) return `${h} h ${m} min`;
  return `${m}:${String(ss).padStart(2, "0")}`;
}
