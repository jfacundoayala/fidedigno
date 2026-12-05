// Qué toca hacer ahora en una garantía, según el estado, el rol y la hora.
// Solo TypeScript borrable (sin enums ni namespaces) y sin tocar el DOM ni la
// red, para poder probarlo con `node --test`.

/** 7 decimales, como cualquier asset de Stellar. */
export const UNIDAD = 10_000_000n;

/** 67120000000n → "S/ 6,712.00" (con BigInt, sin pasar por Number). */
export function soles(u: bigint): string {
  const neg = u < 0n;
  const a = neg ? -u : u;
  const centavos = (a + UNIDAD / 200n) / (UNIDAD / 100n); // redondea al centavo
  const ent = (centavos / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const dec = (centavos % 100n).toString().padStart(2, "0");
  return `${neg ? "-" : ""}S/ ${ent}.${dec}`;
}

export type EstadoFlujo =
  | "Creada"
  | "Activa"
  | "EnSalida"
  | "Reclamada"
  | "EnDisputa"
  | "Cerrada"
  | "Cancelada";

export type Rol = "propietario" | "inquilino" | "árbitro" | "observador";

/** Lo mínimo que se necesita de la garantía (la de chain.ts encaja tal cual). */
export interface GarantiaFlujo {
  dueno: string;
  estado: { tag: EstadoFlujo };
  saldo: bigint;
  reclamado: bigint;
  salida_en: bigint;
  reclamo_en: bigint;
  disputa_en: bigint;
  terminos: {
    inquilino: string;
    arbitro: string;
    monto: bigint;
    renta: bigint;
    fin_contrato: bigint;
    plazos: { reclamo: bigint; respuesta: bigint; arbitro: bigint };
  };
}

/** Propuestas pendientes que lee el contrato aparte de la garantía. */
export interface ExtraFlujo {
  acuerdo?: { propone: string; al_dueno: bigint };
  salida?: { propone: string; en?: bigint };
  prorroga?: { propone: string; nuevo_fin: bigint; en?: bigint };
}

export type AccionId =
  | "depositar"
  | "cancelar"
  | "confirmar_salida"
  | "proponer_salida"
  | "registrar_salida"
  | "aceptar_prorroga"
  | "proponer_prorroga"
  | "dar_conformidad"
  | "reclamar"
  | "devolver_sin_reclamo"
  | "aceptar_reclamo"
  | "disputar"
  | "ejecutar_reclamo_firme"
  | "laudar"
  | "liquidar_sin_laudo"
  | "aceptar_acuerdo"
  | "proponer_acuerdo"
  | "extender"
  | "ninguna";

export interface Disponible {
  accion: Exclude<AccionId, "ninguna">;
  etiqueta: string;
  /** Candidata al botón principal. Las demás van en "Más opciones". */
  principal: boolean;
}

export interface Siguiente {
  accion: AccionId;
  etiqueta: string;
  /** Hay que esperar a otra parte. `hasta` es el vencimiento (segundos Unix), si lo hay. */
  esperando?: { texto: string; hasta?: bigint };
}

const DIA = 86_400n;

export function rolDe(g: GarantiaFlujo, yo: string | undefined): Rol {
  if (!yo) return "observador";
  if (yo === g.dueno) return "propietario";
  if (yo === g.terminos.inquilino) return "inquilino";
  if (yo === g.terminos.arbitro) return "árbitro";
  return "observador";
}

/** Posición en la línea de tiempo: Creada, Activa, Salida o reclamo, Cerrada. -1 si se canceló. */
export function paso(tag: EstadoFlujo): number {
  switch (tag) {
    case "Creada":
      return 0;
    case "Activa":
      return 1;
    case "EnSalida":
    case "Reclamada":
    case "EnDisputa":
      return 2;
    case "Cerrada":
      return 3;
    case "Cancelada":
      return -1;
  }
}

function fechaCorta(s: bigint): string {
  return new Date(Number(s) * 1000).toLocaleDateString("es-PE");
}

/** Las propuestas de salida o prórroga duran el plazo de respuesta, o un día como mínimo. */
function vigencia(g: GarantiaFlujo): bigint {
  return g.terminos.plazos.respuesta > DIA ? g.terminos.plazos.respuesta : DIA;
}

/**
 * Quita las propuestas de salida o prórroga que ya vencieron, con la misma regla
 * del contrato (vencida si ahora > en + vigencia). La red las rechazaría.
 */
export function vigentes(g: GarantiaFlujo, extra: ExtraFlujo, ahora: bigint): ExtraFlujo {
  const viva = (en?: bigint) => en === undefined || ahora <= en + vigencia(g);
  return {
    ...extra,
    salida: extra.salida && viva(extra.salida.en) ? extra.salida : undefined,
    prorroga: extra.prorroga && viva(extra.prorroga.en) ? extra.prorroga : undefined,
  };
}

/** Todas las acciones que esta cuenta puede tomar ahora, en orden de prioridad. */
export function accionesDisponibles(
  g: GarantiaFlujo,
  rol: Rol,
  ahora: bigint,
  extraCrudo: ExtraFlujo,
): Disponible[] {
  const extra = vigentes(g, extraCrudo, ahora);
  const t = g.terminos;
  const tag = g.estado.tag;
  const out: Disponible[] = [];
  const add = (accion: Disponible["accion"], etiqueta: string, principal: boolean) =>
    out.push({ accion, etiqueta, principal });
  const parte = rol === "propietario" || rol === "inquilino";
  const yoAddr = rol === "propietario" ? g.dueno : t.inquilino;
  const deLaOtra = (propone: string) => parte && propone !== yoAddr;

  if (tag === "Creada") {
    if (rol === "inquilino") add("depositar", `Depositar ${soles(t.monto)}`, true);
    if (rol === "propietario") add("cancelar", "Cancelar garantía", false);
  }

  if (tag === "Activa" && parte) {
    const salida = extra.salida;
    const prorroga = extra.prorroga;
    const salidaAjena = !!salida && deLaOtra(salida.propone);
    const prorrogaAjena = !!prorroga && deLaOtra(prorroga.propone);
    if (salidaAjena) add("confirmar_salida", "Confirmar salida", true);
    if (prorrogaAjena && prorroga) {
      add("aceptar_prorroga", `Aceptar prórroga hasta el ${fechaCorta(prorroga.nuevo_fin)}`, !salida);
    }
    const antesDelFin = ahora < t.fin_contrato;
    const sinSalidaPendiente = !salida;
    // Con el alquiler en curso nadie tiene que hacer nada: la salida anticipada va en "Más opciones".
    if (antesDelFin) add("proponer_salida", "Proponer salida anticipada", false);
    else add("registrar_salida", "Registrar salida", sinSalidaPendiente);
    add("proponer_prorroga", "Proponer prórroga", false);
  }

  if (tag === "EnSalida") {
    if (ahora > g.salida_en + t.plazos.reclamo) {
      add("devolver_sin_reclamo", "Devolver garantía", true);
    } else if (rol === "propietario") {
      add("dar_conformidad", "Dar conformidad y devolver todo", true);
      add("reclamar", "Hacer un reclamo", false);
    }
  }

  if (tag === "Reclamada") {
    const vencida = ahora > g.reclamo_en + t.plazos.respuesta;
    if (vencida) {
      const etiqueta =
        rol === "inquilino"
          ? `Pagar lo reclamado (${soles(g.reclamado)}), venció tu plazo`
          : rol === "propietario"
            ? `Cobrar lo reclamado (${soles(g.reclamado)})`
            : "Ejecutar el reclamo";
      add("ejecutar_reclamo_firme", etiqueta, true);
    }
    else if (rol === "inquilino") {
      add("aceptar_reclamo", `Aceptar reclamo de ${soles(g.reclamado)}`, true);
      add("disputar", "Disputar el reclamo", false);
    }
  }

  if (tag === "EnDisputa") {
    if (ahora > g.disputa_en + t.plazos.arbitro) {
      add("liquidar_sin_laudo", "Devolver garantía", true);
    } else if (rol === "árbitro") {
      add("laudar", "Emitir laudo", true);
    }
  }

  // El inquilino ya no puede proponer ni aceptar un acuerdo si venció su plazo de respuesta.
  const inquilinoFueraDePlazo = tag === "Reclamada" && rol === "inquilino" && ahora > g.reclamo_en + t.plazos.respuesta;
  if ((tag === "Reclamada" || tag === "EnDisputa") && parte && !inquilinoFueraDePlazo) {
    const acuerdo = extra.acuerdo;
    if (acuerdo && deLaOtra(acuerdo.propone)) {
      // Un acuerdo que la otra parte ya propuso pasa por delante de todo lo demás.
      out.unshift({
        accion: "aceptar_acuerdo",
        etiqueta: `Aceptar el acuerdo (${soles(acuerdo.al_dueno)} al propietario)`,
        principal: true,
      });
    }
    add("proponer_acuerdo", "Proponer un acuerdo", false);
  }

  if (tag !== "Cerrada" && tag !== "Cancelada") add("extender", "Renovar almacenamiento en la red", false);
  return out;
}

/** El único botón principal de la pantalla, o a quién se espera si hoy no toca firmar. */
export function siguienteAccion(
  g: GarantiaFlujo,
  rol: Rol,
  ahoraSeg: bigint,
  extra: ExtraFlujo,
): Siguiente {
  const principal = accionesDisponibles(g, rol, ahoraSeg, extra).find((a) => a.principal);
  if (principal) return { accion: principal.accion, etiqueta: principal.etiqueta };
  return { accion: "ninguna", etiqueta: "", esperando: esperandoA(g, rol, vigentes(g, extra, ahoraSeg)) };
}

function esperandoA(g: GarantiaFlujo, rol: Rol, extra: ExtraFlujo): Siguiente["esperando"] {
  const t = g.terminos;
  const tag = g.estado.tag;
  const otra = rol === "propietario" ? "inquilino" : "propietario";
  if (tag === "Creada" && rol === "propietario") return { texto: "Esperando al inquilino…" };
  if (tag === "Activa" && (rol === "propietario" || rol === "inquilino") && extra.salida) {
    const en = extra.salida.en;
    return { texto: `Esperando al ${otra}…`, hasta: en === undefined ? undefined : en + vigencia(g) };
  }
  if (tag === "EnSalida" && rol === "inquilino") {
    return { texto: "Esperando al propietario…", hasta: g.salida_en + t.plazos.reclamo };
  }
  if (tag === "Reclamada" && rol === "propietario") {
    return { texto: "Esperando al inquilino…", hasta: g.reclamo_en + t.plazos.respuesta };
  }
  if (tag === "EnDisputa" && (rol === "propietario" || rol === "inquilino")) {
    return { texto: "Esperando al árbitro…", hasta: g.disputa_en + t.plazos.arbitro };
  }
  return undefined;
}
