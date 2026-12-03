// Pantallas del dueño, el inquilino y el árbitro.

import "./polyfill.ts";
import { Buffer } from "buffer";
import {
  CONFIG,
  aUnidades,
  agregarPen,
  alCambiarCuenta,
  cuenta,
  escribir,
  hashArchivos,
  hex,
  iniciarBilleteras,
  leer,
  mensajeDeError,
  pedirPen,
  saldoPen,
  soles,
  type Acuerdo,
  type ConceptoTag,
  type Historial,
  type Prorroga,
  type SalidaPropuesta,
  type EstadoTag,
  type Garantia,
  type Rubro,
} from "./chain.ts";

const MIN = 60n;
const DIA = 86_400n;
const PLAZOS = {
  demo: { reclamo: 3n * MIN, respuesta: 3n * MIN, arbitro: 3n * MIN },
  real: { reclamo: 5n * DIA, respuesta: 7n * DIA, arbitro: 30n * DIA },
};

const ESTADOS: Record<EstadoTag, string> = {
  Creada: "Esperando el depósito del inquilino",
  Activa: "Alquiler en curso: la garantía está bloqueada",
  EnSalida: "Inmueble devuelto: corre la ventana de reclamo del dueño",
  Reclamada: "El dueño reclamó: corre el plazo del inquilino para responder",
  EnDisputa: "En disputa: decide el árbitro o un acuerdo de las partes",
  Cerrada: "Cerrada: la garantía ya se pagó",
  Cancelada: "Cancelada antes del depósito",
};

const CONCEPTOS: Record<ConceptoTag, string> = {
  RentaImpaga: "Renta impaga",
  Servicios: "Servicios impagos",
  Danos: "Daños",
  Limpieza: "Limpieza",
};

// ---------- Checklist del acta (por ambiente) ----------

const AMBIENTES = [
  "Sala y comedor",
  "Cocina",
  "Baños",
  "Dormitorios",
  "Pisos y paredes",
  "Puertas, ventanas y cerraduras",
  "Instalaciones (luz, agua, gas)",
  "Llaves entregadas",
  "Medidor de luz",
  "Medidor de agua",
];
const ESTADOS_ITEM = ["Bueno", "Regular", "Con daños", "Sucio", "No aplica"];

/** Un checklist por ambiente: estado y observación (o lectura del medidor). */
function checklist(titulo: string): HTMLFieldSetElement {
  const fs = document.createElement("fieldset");
  fs.className = "checklist";
  fs.innerHTML =
    `<legend>${esc(titulo)}</legend>` +
    AMBIENTES.map(
      (a, i) => `
      <div class="item">
        <span>${esc(a)}</span>
        <select data-i="${i}" aria-label="Estado: ${esc(a)}">${ESTADOS_ITEM.map((e) => `<option>${e}</option>`).join("")}</select>
        <input data-i="${i}" placeholder="Observación o lectura" aria-label="Observación: ${esc(a)}" />
      </div>`,
    ).join("");
  return fs;
}

/** Convierte el checklist en un archivo JSON que entra en el hash del acta. */
function actaArchivo(fs: HTMLFieldSetElement, nombre: string): File {
  const items = AMBIENTES.map((ambiente, i) => ({
    ambiente,
    estado: $<HTMLSelectElement>(`select[data-i="${i}"]`, fs).value,
    nota: $<HTMLInputElement>(`input[data-i="${i}"]`, fs).value.trim(),
  }));
  const json = JSON.stringify({ version: 1, items }, null, 2);
  return new File([json], nombre, { type: "application/json" });
}

function descargar(f: File): void {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(f);
  a.download = f.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function $<T extends HTMLElement>(sel: string, raiz: ParentNode = document): T {
  const el = raiz.querySelector(sel);
  if (!el) throw new Error(`Falta ${sel}`);
  return el as T;
}

function estado(el: HTMLElement, texto: string, tipo: "ok" | "error" | "" = ""): void {
  el.textContent = texto;
  el.className = `status ${tipo}`;
}

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function corta(a: string): string {
  return `${a.slice(0, 5)}…${a.slice(-4)}`;
}

/** Corre una acción con un mensaje de estado y maneja el error. */
async function accion(el: HTMLElement, texto: string, fn: () => Promise<void>): Promise<void> {
  estado(el, `${texto}… Revisá tu billetera.`);
  try {
    await fn();
    estado(el, "Listo.", "ok");
  } catch (e) {
    estado(el, mensajeDeError(e), "error");
  }
}

// ---------- Billetera y PEN ----------

iniciarBilleteras($("#billetera"));

async function mostrarCuenta(a: string | undefined): Promise<void> {
  const el = $("#cuenta");
  if (!a) {
    estado(el, "Conectá tu billetera (Varial/Freighter, xBull, Albedo, LOBSTR, etc.).");
    return;
  }
  try {
    const s = await saldoPen(a);
    estado(el, `Cuenta ${corta(a)} · ${s === undefined ? "todavía sin PEN" : soles(s)}`, "ok");
  } catch {
    estado(el, `Cuenta ${corta(a)} · no encontrada en Testnet (fondeala con Friendbot).`, "error");
  }
  if (idActual) void cargar(idActual);
}
alCambiarCuenta((a) => void mostrarCuenta(a));
void mostrarCuenta(undefined);

$("#btn-trust").addEventListener("click", () =>
  accion($("#pen-estado"), "Agregando PEN", async () => {
    await agregarPen();
    await mostrarCuenta(cuenta());
  }),
);
$("#btn-canilla").addEventListener("click", () =>
  accion($("#pen-estado"), "Pidiendo PEN de prueba", async () => {
    await pedirPen();
    await mostrarCuenta(cuenta());
  }),
);

// ---------- Pestañas ----------

for (const b of document.querySelectorAll<HTMLButtonElement>("[data-tab]")) {
  b.addEventListener("click", () => mostrarTab(b.dataset.tab!));
}
function mostrarTab(tab: string): void {
  for (const b of document.querySelectorAll<HTMLButtonElement>("[data-tab]")) {
    b.classList.toggle("activo", b.dataset.tab === tab);
    $(`#tab-${b.dataset.tab}`).hidden = b.dataset.tab !== tab;
  }
}

// ---------- Crear ----------

const fin = $<HTMLInputElement>("#form-crear input[name=fin]");
fin.valueAsDate = new Date(Date.now() + 365 * 86_400_000);
const checklistEntrada = checklist("Checklist del acta de entrada, por ambiente");
$("#checklist-entrada").replaceWith(checklistEntrada);

$<HTMLFormElement>("#form-crear").addEventListener("submit", (ev) => {
  ev.preventDefault();
  const f = new FormData(ev.target as HTMLFormElement);
  const el = $("#crear-estado");
  void accion(el, "Creando la garantía", async () => {
    const dueno = cuenta();
    if (!dueno) throw new Error("Conectá una billetera primero.");
    if (!CONFIG.penSac) throw new Error("Falta VITE_PEN_SAC.");
    const renta = aUnidades(String(f.get("renta")));
    const meses = BigInt(String(f.get("meses")));
    const contrato = $<HTMLInputElement>("#form-crear input[name=contrato]").files!;
    const fotos = $<HTMLInputElement>("#form-crear input[name=acta]").files!;
    const actaJson = actaArchivo(checklistEntrada, "acta-entrada.json");
    const acta = [...fotos, actaJson];
    const id = await escribir<bigint>("crear", {
      dueno,
      terminos: {
        inquilino: String(f.get("inquilino")).trim(),
        arbitro: String(f.get("arbitro")).trim(),
        token: CONFIG.penSac,
        renta,
        monto: renta * meses,
        fin_contrato: BigInt(Math.floor(new Date(String(f.get("fin"))).getTime() / 1000)),
        plazos: PLAZOS[String(f.get("plazos")) as keyof typeof PLAZOS],
        hash_contrato: Buffer.from(await hashArchivos(contrato)),
        acta_entrada: Buffer.from(await hashArchivos(acta)),
      },
    });
    mostrarTab("ver");
    $<HTMLInputElement>("#form-buscar input[name=id]").value = String(id);
    await cargar(id);
    descargar(actaJson);
    estado(
      el,
      `Garantía N.º ${id} creada. Pasale al inquilino el número, las fotos y el archivo acta-entrada.json que se acaba de bajar.`,
      "ok",
    );
  });
});

// ---------- Ver ----------

let idActual: bigint | undefined;
let reloj: number | undefined;

$<HTMLFormElement>("#form-buscar").addEventListener("submit", (ev) => {
  ev.preventDefault();
  const id = BigInt(String(new FormData(ev.target as HTMLFormElement).get("id")));
  void cargar(id);
});

async function cargar(id: bigint): Promise<void> {
  idActual = id;
  const el = $("#ver-estado");
  try {
    const g = await leer<Garantia>("obtener", { id });
    const opcional = <T,>(p: Promise<T>) => p.catch(() => undefined);
    const [acuerdo, salida, prorroga, histInq, histDueno] = await Promise.all([
      opcional(leer<Acuerdo>("acuerdo", { id })),
      opcional(leer<SalidaPropuesta>("salida_propuesta", { id })),
      opcional(leer<Prorroga>("prorroga", { id })),
      opcional(leer<Historial>("historial", { cuenta: g.terminos.inquilino })),
      opcional(leer<Historial>("historial", { cuenta: g.dueno })),
    ]);
    pintar(id, g, { acuerdo, salida, prorroga, histInq, histDueno });
    estado(el, "");
  } catch (e) {
    $("#detalle").innerHTML = "";
    estado(el, mensajeDeError(e), "error");
  }
}

function vence(desde: bigint, plazo: bigint): { fecha: Date; falta: number } {
  const t = Number(desde + plazo) * 1000;
  return { fecha: new Date(t), falta: t - Date.now() };
}

function cuentaRegresiva(ms: number): string {
  if (ms <= 0) return "venció";
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86_400);
  const h = Math.floor((s % 86_400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return d > 0 ? `${d} d ${h} h ${m} min` : `${h} h ${m} min ${ss} s`;
}

interface Extra {
  acuerdo?: Acuerdo;
  salida?: SalidaPropuesta;
  prorroga?: Prorroga;
  histInq?: Historial;
  histDueno?: Historial;
}

const fecha = (s: bigint) => new Date(Number(s) * 1000).toLocaleDateString("es-PE");

function textoHistorial(h: Historial | undefined, rol: "inquilino" | "dueño"): string {
  if (!h) return "sin datos";
  if (rol === "inquilino") {
    if (h.como_inquilino === 0) return "todavía sin garantías cerradas como inquilino";
    return `${h.como_inquilino} garantía(s) cerrada(s) como inquilino, ${h.devueltas_completas} devuelta(s) completa(s), ${h.disputas} con disputa`;
  }
  if (h.como_dueno === 0) return "todavía sin garantías cerradas como dueño";
  return `${h.como_dueno} garantía(s) cerrada(s) como dueño, reclamó en ${h.con_reclamo}, ${h.disputas} con disputa`;
}

function pintar(id: bigint, g: Garantia, x: Extra): void {
  const { acuerdo } = x;
  const yo = cuenta();
  const t = g.terminos;
  const soyDueno = yo === g.dueno;
  const soyInquilino = yo === t.inquilino;
  const soyArbitro = yo === t.arbitro;
  const rol = soyDueno ? "dueño" : soyInquilino ? "inquilino" : soyArbitro ? "árbitro" : "observador";
  const tag = g.estado.tag;

  let plazo: { texto: string; desde: bigint; dur: bigint } | undefined;
  if (tag === "EnSalida") plazo = { texto: "Ventana de reclamo del dueño", desde: g.salida_en, dur: t.plazos.reclamo };
  if (tag === "Reclamada") plazo = { texto: "Plazo del inquilino para responder", desde: g.reclamo_en, dur: t.plazos.respuesta };
  if (tag === "EnDisputa") plazo = { texto: "Plazo del árbitro", desde: g.disputa_en, dur: t.plazos.arbitro };

  const rubros = g.rubros
    .map((r: Rubro) => `<li>${CONCEPTOS[r.concepto.tag]}: ${soles(r.monto)} <code title="hash de la prueba">${hex(r.prueba).slice(0, 12)}…</code></li>`)
    .join("");

  $("#detalle").innerHTML = `
    <article class="card">
      <h3>Garantía N.º ${id} <span class="pill">${esc(tag)}</span></h3>
      <p><strong>${ESTADOS[tag]}</strong></p>
      ${plazo ? `<p class="reloj" id="reloj">${plazo.texto}: …</p>` : ""}
      <dl>
        <dt>Fin del contrato</dt><dd>${fecha(t.fin_contrato)}</dd>
        <dt>Monto</dt><dd>${soles(t.monto)} (${(Number(t.monto) / Number(t.renta)).toFixed(1)} rentas de ${soles(t.renta)})</dd>
        <dt>Guardado hoy</dt><dd>${soles(g.saldo)}</dd>
        <dt>Pagado al dueño</dt><dd>${soles(g.pagado_dueno)}</dd>
        <dt>Devuelto al inquilino</dt><dd>${soles(g.devuelto_inquilino)}</dd>
        <dt>Dueño</dt><dd><code>${corta(g.dueno)}</code></dd>
        <dt>Inquilino</dt><dd><code>${corta(t.inquilino)}</code></dd>
        <dt>Árbitro</dt><dd><code>${corta(t.arbitro)}</code></dd>
        <dt>Contrato (hash)</dt><dd><code>${hex(t.hash_contrato).slice(0, 16)}…</code></dd>
        <dt>Acta de entrada</dt><dd><code>${hex(t.acta_entrada).slice(0, 16)}…</code></dd>
        ${g.acta_salida ? `<dt>Acta de salida</dt><dd><code>${hex(g.acta_salida).slice(0, 16)}…</code></dd>` : ""}
      </dl>
      ${rubros ? `<p><strong>Reclamo (${soles(g.reclamado)}):</strong></p><ul>${rubros}</ul>` : ""}
      ${x.salida ? `<p class="aviso">Salida anticipada propuesta por ${x.salida.propone === g.dueno ? "el dueño" : "el inquilino"}. Falta que la otra parte la confirme: hasta entonces no corre ninguna ventana.</p>` : ""}
      ${x.prorroga ? `<p class="aviso">Prórroga propuesta por ${x.prorroga.propone === g.dueno ? "el dueño" : "el inquilino"} hasta el ${fecha(x.prorroga.nuevo_fin)}. Falta que la otra parte la acepte.</p>` : ""}
      <div class="historial">
        <p><strong>Historial verificable</strong> <span class="muted">(lo lleva el contrato, sin datos personales)</span></p>
        <ul>
          <li>Inquilino: ${textoHistorial(x.histInq, "inquilino")}</li>
          <li>Dueño: ${textoHistorial(x.histDueno, "dueño")}</li>
        </ul>
      </div>
      ${acuerdo ? `<p class="aviso">Acuerdo propuesto por ${acuerdo.propone === g.dueno ? "el dueño" : "el inquilino"}: ${soles(acuerdo.al_dueno)} al dueño, el resto al inquilino.</p>` : ""}
      <p class="muted">Estás viendo como <strong>${rol}</strong>.</p>
      <div id="acciones"></div>
      <p id="accion-estado" class="status" role="status"></p>
    </article>`;

  if (reloj) clearInterval(reloj);
  if (plazo) {
    const p = plazo;
    const tick = () => {
      const v = vence(p.desde, p.dur);
      const r = document.getElementById("reloj");
      if (r) r.textContent = `${p.texto}: ${cuentaRegresiva(v.falta)} (vence ${v.fecha.toLocaleString("es-PE")})`;
    };
    tick();
    reloj = window.setInterval(tick, 1000);
  }

  acciones(id, g, x, { soyDueno, soyInquilino, soyArbitro });
}

interface Roles {
  soyDueno: boolean;
  soyInquilino: boolean;
  soyArbitro: boolean;
}

function acciones(id: bigint, g: Garantia, x: Extra, r: Roles): void {
  const { acuerdo } = x;
  const cont = $("#acciones");
  const st = () => $("#accion-estado");
  const t = g.terminos;
  const tag = g.estado.tag;
  const ahora = BigInt(Math.floor(Date.now() / 1000));
  const yo = cuenta();

  const boton = (texto: string, fn: () => Promise<void>, clase = "") => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = texto;
    if (clase) b.className = clase;
    b.addEventListener("click", () =>
      accion(st(), texto, async () => {
        await fn();
        await cargar(id);
      }),
    );
    cont.append(b);
  };
  const archivo = (texto: string, multiple = true): HTMLInputElement => {
    const l = document.createElement("label");
    l.className = "file";
    l.textContent = texto;
    const i = document.createElement("input");
    i.type = "file";
    i.multiple = multiple;
    l.append(i);
    cont.append(l);
    return i;
  };
  const hashDe = async (i: HTMLInputElement) => Buffer.from(await hashArchivos(i.files ?? []));

  if (tag === "Creada" && r.soyInquilino) {
    const acta = archivo("Las mismas fotos del acta de entrada y el archivo acta-entrada.json que te pasó el dueño");
    boton("Confirmar acta y depositar", async () => {
      await escribir("depositar", { id, acta_entrada: await hashDe(acta) });
    });
  }
  if (tag === "Creada" && r.soyDueno) {
    boton("Cancelar garantía", () => escribir("cancelar", { id }), "secondary");
  }
  if (tag === "Activa" && (r.soyDueno || r.soyInquilino)) {
    const det = document.createElement("details");
    det.innerHTML = `<summary>Checklist del acta de salida (compará con el de entrada)</summary>`;
    const lista = checklist("Estado al devolver el inmueble");
    det.append(lista);
    cont.append(det);
    const fotos = archivo("Fotos del acta de salida");
    const antesDelFin = ahora < t.fin_contrato;
    boton(
      antesDelFin
        ? "Proponer la salida anticipada (la otra parte la confirma)"
        : "Registrar la salida (devolución del inmueble)",
      async () => {
        const actaJson = actaArchivo(lista, "acta-salida.json");
        const hash = Buffer.from(await hashArchivos([...(fotos.files ?? []), actaJson]));
        await escribir("registrar_salida", { id, por: yo, acta_salida: hash });
        descargar(actaJson);
      },
    );
    if (antesDelFin) {
      const nota = document.createElement("p");
      nota.className = "muted";
      nota.textContent = `Antes del fin del contrato (${fecha(t.fin_contrato)}) la salida necesita las dos firmas: así nadie puede terminar el alquiler a espaldas del otro.`;
      cont.append(nota);
    }
    if (x.salida && x.salida.propone !== yo) {
      boton("Confirmar la salida y firmar la misma acta", () => escribir("confirmar_salida", { id, por: yo }));
    }
    if (x.prorroga && x.prorroga.propone !== yo) {
      boton(`Aceptar la prórroga hasta el ${fecha(x.prorroga.nuevo_fin)}`, () =>
        escribir("aceptar_prorroga", { id, por: yo }),
      );
    }
    const pro = document.createElement("details");
    pro.innerHTML = `<summary>Proponer una prórroga (renovación del contrato)</summary>`;
    const nuevoFin = document.createElement("input");
    nuevoFin.type = "date";
    nuevoFin.setAttribute("aria-label", "Nuevo fin del contrato");
    pro.append(nuevoFin);
    cont.append(pro);
    boton(
      "Proponer prórroga",
      async () => {
        if (!nuevoFin.value) throw new Error("Elegí la nueva fecha de fin.");
        const nuevo = BigInt(Math.floor(new Date(nuevoFin.value).getTime() / 1000));
        await escribir("proponer_prorroga", { id, por: yo, nuevo_fin: nuevo });
      },
      "secondary",
    );
  }
  if (tag === "EnSalida") {
    const vencida = ahora > g.salida_en + t.plazos.reclamo;
    if (r.soyDueno && !vencida) {
      boton("Dar conformidad: devolver todo ya", () => escribir("dar_conformidad", { id }));
      formReclamo(cont, id, g);
    }
    if (vencida) boton("Devolver la garantía al inquilino (venció la ventana)", () => escribir("devolver_sin_reclamo", { id }));
  }
  if (tag === "Reclamada") {
    const vencida = ahora > g.reclamo_en + t.plazos.respuesta;
    if (r.soyInquilino && !vencida) {
      boton("Aceptar el reclamo", () => escribir("aceptar_reclamo", { id }));
      boton("Disputar el reclamo", () => escribir("disputar", { id }), "secondary");
    }
    if (vencida) boton("Ejecutar el reclamo (el inquilino no respondió)", () => escribir("ejecutar_reclamo_firme", { id }));
  }
  if (tag === "EnDisputa") {
    const vencida = ahora > g.disputa_en + t.plazos.arbitro;
    if (r.soyArbitro && !vencida) {
      const monto = document.createElement("input");
      monto.placeholder = `Monto al dueño (S/, máximo ${soles(g.reclamado)})`;
      monto.inputMode = "decimal";
      cont.append(monto);
      const laudo = archivo("Laudo firmado (PDF)", false);
      boton("Emitir laudo", async () => {
        await escribir("laudar", { id, al_dueno: aUnidades(monto.value), hash_laudo: await hashDe(laudo) });
      });
    }
    if (vencida) boton("Devolver todo al inquilino (el árbitro no decidió)", () => escribir("liquidar_sin_laudo", { id }));
  }
  if ((tag === "Reclamada" || tag === "EnDisputa") && (r.soyDueno || r.soyInquilino)) {
    if (acuerdo && acuerdo.propone !== yo) {
      boton(`Aceptar el acuerdo (${soles(acuerdo.al_dueno)} al dueño)`, () => escribir("aceptar_acuerdo", { id, por: yo }));
    }
    const det = document.createElement("details");
    det.innerHTML = `<summary>Proponer un acuerdo (por ejemplo, lo firmado en la conciliación gratuita del MINJUS)</summary>`;
    const monto = document.createElement("input");
    monto.placeholder = `Monto al dueño (S/, máximo ${soles(g.saldo)})`;
    monto.inputMode = "decimal";
    det.append(monto);
    cont.append(det);
    const doc = archivo("Acta de conciliación o documento del acuerdo", false);
    det.append(doc.parentElement!);
    boton("Proponer acuerdo", async () => {
      await escribir("proponer_acuerdo", { id, por: yo, al_dueno: aUnidades(monto.value), hash: await hashDe(doc) });
    }, "secondary");
  }
  if (!cont.children.length && tag !== "Cerrada" && tag !== "Cancelada") {
    cont.innerHTML = `<p class="muted">No hay acciones para tu cuenta en este momento.</p>`;
  }
}

function formReclamo(cont: HTMLElement, id: bigint, g: Garantia): void {
  const det = document.createElement("details");
  det.innerHTML = `
    <summary>Reclamar (solo renta impaga, servicios, daños o limpieza, con prueba)</summary>
    <p class="muted">Lo que no reclames vuelve al inquilino en el acto.</p>
    <p class="aviso"><strong>El desgaste normal por uso no se cobra.</strong> Daños y limpieza se comparan con el acta de entrada: la prueba (fotos, boletas, presupuestos) no puede contradecirla.</p>
    <div class="rubros"></div>
    <button type="button" class="secondary" data-mas>+ Agregar rubro</button>
    <button type="button" data-enviar>Firmar y reclamar</button>`;
  cont.append(det);
  const lista = $(".rubros", det);
  const agregar = () => {
    const fila = document.createElement("div");
    fila.className = "rubro";
    fila.innerHTML = `
      <select>${Object.entries(CONCEPTOS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select>
      <input inputmode="decimal" placeholder="Monto S/" />
      <input type="file" multiple title="Prueba" />`;
    lista.append(fila);
  };
  agregar();
  $("[data-mas]", det).addEventListener("click", agregar);
  $("[data-enviar]", det).addEventListener("click", () =>
    accion($("#accion-estado"), "Reclamando", async () => {
      const rubros = [];
      for (const fila of lista.querySelectorAll<HTMLElement>(".rubro")) {
        const sel = $<HTMLSelectElement>("select", fila).value as ConceptoTag;
        const monto = aUnidades($<HTMLInputElement>("input[inputmode]", fila).value);
        const files = $<HTMLInputElement>("input[type=file]", fila).files ?? [];
        rubros.push({
          concepto: { tag: sel, values: undefined },
          monto,
          prueba: Buffer.from(await hashArchivos(files)),
        });
      }
      const total = rubros.reduce((s, x) => s + x.monto, 0n);
      if (total > g.saldo) throw new Error(`El reclamo (${soles(total)}) supera la garantía (${soles(g.saldo)}).`);
      await escribir("reclamar", { id, rubros });
      await cargar(id);
    }),
  );
}

// ---------- Cláusula ----------

const CLAUSULA = `CLÁUSULA ARBITRAL Y DE GARANTÍA

1. La garantía de S/ [monto] se deposita en el contrato de Stellar [id del contrato], garantía N.º [número], y se rige por sus reglas: devolución total si el arrendador no reclama dentro de [plazo] desde el acta de salida; descuentos solo por renta impaga, servicios impagos, daños o limpieza, con prueba y comparados con el acta de entrada, sin cobrar el desgaste normal; y devolución inmediata de lo no reclamado.

2. Toda controversia sobre la garantía que no se resuelva por acuerdo de las partes se someterá a arbitraje de derecho, administrado por el Centro de Arbitraje Popular "Arbitra Perú" del Ministerio de Justicia y Derechos Humanos, conforme a su reglamento, ante un árbitro único designado de común acuerdo por las partes o, a falta de acuerdo, por el Centro.

3. Las partes designan como cuenta del árbitro en el contrato de Stellar a: [cuenta G...]. El laudo se ejecutará en dicho contrato.`;

$("#clausula").textContent = CLAUSULA;
$("#btn-copiar").addEventListener("click", () => void navigator.clipboard.writeText(CLAUSULA));

