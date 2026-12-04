// Pantallas del propietario, el inquilino y el árbitro.

import "./polyfill.ts";
import "./hero.ts";
import { Buffer } from "buffer";
import {
  CONFIG,
  MIN_MONTO,
  MIN_PLAZO,
  MIN_PLAZO_PRODUCCION,
  minPlazo,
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
  type Terminos,
} from "./chain.ts";

const MIN = 60n;
const DIA = 86_400n;
const PLAZOS = {
  demo: { reclamo: 3n * MIN, respuesta: 3n * MIN, arbitro: 3n * MIN },
  real: { reclamo: 5n * DIA, respuesta: 7n * DIA, arbitro: 30n * DIA },
};

const ESTADOS: Record<EstadoTag, string> = {
  Creada: "Esperando el depósito del inquilino",
  Activa: "Alquiler en curso, con la garantía bloqueada",
  EnSalida: "Inmueble devuelto, corre el plazo de reclamo del propietario",
  Reclamada: "El propietario hizo un reclamo, corre el plazo del inquilino para responder",
  EnDisputa: "En disputa, la define el árbitro o un acuerdo entre las partes",
  Cerrada: "Cerrada, la garantía ya fue pagada",
  Cancelada: "Cancelada antes del depósito",
};

/** Nombre visible del estado (el contrato usa nombres internos). */
const ESTADO_PILL: Record<EstadoTag, string> = {
  Creada: "Creada",
  Activa: "Activa",
  EnSalida: "En salida",
  Reclamada: "Reclamada",
  EnDisputa: "En disputa",
  Cerrada: "Cerrada",
  Cancelada: "Cancelada",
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
        <select data-i="${i}" aria-label="Estado de ${esc(a)}">${ESTADOS_ITEM.map((e) => `<option>${e}</option>`).join("")}</select>
        <input data-i="${i}" placeholder="Observación o lectura" aria-label="Observación de ${esc(a)}" />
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
  el.classList.add("status");
  el.classList.remove("ok", "error");
  if (tipo) el.classList.add(tipo);
}

/** "2026-12-31" → fin de ese día en hora local (new Date("YYYY-MM-DD") sería medianoche UTC). */
function finDelDia(valor: string): bigint {
  const d = new Date(valor + "T23:59:59");
  if (Number.isNaN(d.getTime())) throw new Error("La fecha no es válida.");
  return BigInt(Math.floor(d.getTime() / 1000));
}

/** 259200n → "3 días", 10800n → "3 horas", 180n → "3 minutos". */
function duracion(seg: bigint): string {
  const unidad = (n: bigint, uno: string, varios: string) => `${n} ${n === 1n ? uno : varios}`;
  if (seg % 86_400n === 0n) return unidad(seg / 86_400n, "día", "días");
  if (seg % 3600n === 0n) return unidad(seg / 3600n, "hora", "horas");
  if (seg % 60n === 0n) return unidad(seg / 60n, "minuto", "minutos");
  return unidad(seg, "segundo", "segundos");
}

/** "2 rentas" si es entero; si no, con punto ("1.5 rentas"). */
function rentas(monto: bigint, renta: bigint): string {
  if (renta <= 0n) return "—";
  if (monto % renta === 0n) {
    const n = monto / renta;
    return `${n} ${n === 1n ? "renta" : "rentas"}`;
  }
  return `${(Number((monto * 10n) / renta) / 10).toFixed(1)} rentas`;
}

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function corta(a: string): string {
  return esc(`${a.slice(0, 5)}…${a.slice(-4)}`);
}

/**
 * Corre una acción con un mensaje de estado y maneja el error.
 * Deshabilita `bloquear` mientras se firma y envía, para evitar el doble envío.
 * Si `fn` devuelve un texto, se muestra en lugar del "Listo" genérico.
 */
async function accion(
  el: HTMLElement,
  texto: string,
  fn: () => Promise<string | void>,
  bloquear: HTMLElement[] = [],
): Promise<void> {
  const prev = bloquear.map((b) => b.hasAttribute("disabled"));
  const poner = (v: boolean) =>
    bloquear.forEach((b, i) => {
      if (v) b.setAttribute("disabled", "");
      else if (!prev[i]) b.removeAttribute("disabled");
    });
  poner(true);
  estado(el, `${texto}… Revisa tu billetera.`);
  const firmada = () => estado(el, "Firmada. Esperando que la red la confirme…");
  window.addEventListener("fidedigno:firmada", firmada);
  try {
    const msg = await fn();
    estado(el, msg || "Listo, ya quedó confirmado en la red.", "ok");
  } catch (e) {
    estado(el, mensajeDeError(e), "error");
  } finally {
    window.removeEventListener("fidedigno:firmada", firmada);
    poner(false);
  }
}

// ---------- Billetera y PEN ----------

iniciarBilleteras($("#billetera"));

async function mostrarCuenta(a: string | undefined): Promise<void> {
  const el = $("#cuenta");
  if (!a) {
    estado(el, "Todavía no conectaste una billetera.");
    void revisarRetirable(); // oculta el aviso de una cuenta anterior
    return;
  }
  try {
    const s = await saldoPen(a);
    estado(el, `Cuenta ${corta(a)} · ${s === undefined ? "todavía sin PEN" : soles(s)}`, "ok");
  } catch {
    estado(el, `Cuenta ${corta(a)} · no encontrada en Testnet (puedes cargarle fondos de prueba gratis con Friendbot).`, "error");
  }
  if (idActual) void cargar(idActual);
  else void revisarRetirable();
}

/** Caja para los pagos retenidos, justo debajo de la cuenta. */
function cajaRetirable(): HTMLElement {
  let caja = document.getElementById("retirable");
  if (!caja) {
    caja = document.createElement("div");
    caja.id = "retirable";
    caja.hidden = true;
    $("#cuenta").after(caja);
  }
  return caja;
}

let pedidoRetirable = 0;

/**
 * Si un pago no se pudo enviar a la cuenta conectada (por ejemplo, porque no
 * tenía habilitados los soles), el contrato lo guarda a su nombre. Aquí se
 * muestra y se ofrece retirarlo.
 */
async function revisarRetirable(): Promise<void> {
  const caja = cajaRetirable();
  const mio = ++pedidoRetirable;
  const a = cuenta();
  let monto = 0n;
  if (a) {
    try {
      monto = await leer<bigint>("retirable", { cuenta: a });
    } catch {
      monto = 0n; // despliegue anterior sin esta función, o la red falló
    }
  }
  if (mio !== pedidoRetirable) return;
  if (!a || monto <= 0n) {
    caja.hidden = true;
    caja.innerHTML = "";
    return;
  }
  caja.hidden = false;
  caja.innerHTML = `
    <p class="aviso">Tienes ${soles(monto)} por cobrar de una garantía cerrada. No se pudo enviar a tu cuenta, quizás porque no tenía habilitados los soles de prueba. Habilítalos y retíralo cuando quieras.</p>
    <button type="button">Retirar ${soles(monto)}</button>
    <p class="status" aria-live="polite"></p>`;
  const b = $<HTMLButtonElement>("button", caja);
  const st = $<HTMLElement>(".status", caja);
  b.addEventListener("click", () =>
    accion(
      st,
      "Retirando",
      async () => {
        const cobrado = await escribir<bigint>("retirar", { cuenta: a, destino: a });
        await mostrarCuenta(cuenta());
        return `Listo, retiraste ${soles(cobrado)}.`;
      },
      [b],
    ),
  );
}
alCambiarCuenta((a) => void mostrarCuenta(a));
void mostrarCuenta(undefined);

// Un solo botón: habilita los soles de prueba si hace falta y pide 10,000.
{
  const b = $<HTMLButtonElement>("#btn-preparar");
  const el = $("#pen-estado");
  b.addEventListener("click", () =>
    accion(
      el,
      "Preparando tu billetera",
      async () => {
        const a = cuenta();
        if (!a) throw new Error("Conecta una billetera primero.");
        if ((await saldoPen(a)) === undefined) {
          estado(el, "Paso 1 de 2 · Habilitando los soles de prueba… Revisa tu billetera.");
          await agregarPen();
        }
        estado(el, "Paso 2 de 2 · Pidiendo 10,000 soles de prueba… Revisa tu billetera.");
        await pedirPen();
        await mostrarCuenta(cuenta());
        return "Listo, tu billetera ya tiene soles de prueba.";
      },
      [b],
    ),
  );
}

// ---------- Pestañas ----------

for (const b of document.querySelectorAll<HTMLButtonElement>("[data-tab]")) {
  b.addEventListener("click", () => mostrarTab(b.dataset.tab!));
}
function mostrarTab(tab: string): void {
  for (const b of document.querySelectorAll<HTMLButtonElement>("[data-tab]")) {
    const activa = b.dataset.tab === tab;
    b.classList.toggle("activo", activa);
    b.setAttribute("aria-selected", String(activa));
    $(`#tab-${b.dataset.tab}`).hidden = !activa;
  }
}

// ---------- Crear ----------

const fin = $<HTMLInputElement>("#form-crear input[name=fin]");
fin.valueAsDate = new Date(Date.now() + 365 * 86_400_000);
const checklistEntrada = checklist("Checklist del acta de entrada, por ambiente");
$("#checklist-entrada").replaceWith(checklistEntrada);

// El árbitro de la demostración viene cargado: se toma de la garantía N.º 1.
const campoArbitro = $<HTMLInputElement>("#form-crear input[name=arbitro]");
void leer<Garantia>("obtener", { id: 1n })
  .then((g) => {
    if (!campoArbitro.value) campoArbitro.value = g.terminos.arbitro;
  })
  .catch(() => {});

/** Huella de los archivos elegidos, o de un texto fijo si no se eligió ninguno. */
async function huella(archivos: File[], sinArchivos: string): Promise<Uint8Array> {
  const lista = archivos.length ? archivos : [new File([sinArchivos], "sin-archivos.txt")];
  return hashArchivos(lista);
}

/** Link que abre la garantía directo (lo que el propietario le manda al inquilino). */
function linkDe(id: bigint): string {
  return `${location.origin}${location.pathname}#g=${id}`;
}

function mostrarCompartir(id: bigint | undefined): void {
  const caja = $("#compartir");
  if (id === undefined) {
    caja.innerHTML = "";
    return;
  }
  const link = linkDe(id);
  caja.innerHTML = `
    <div class="compartir">
      <p><strong>3 · Envíale este link al inquilino.</strong> Lo abre, conecta su billetera, revisa los términos y deposita.</p>
      <div class="row">
        <input readonly value="${esc(link)}" aria-label="Link de la garantía" />
        <button type="button" class="secondary" data-copiar>Copiar link</button>
        <a class="boton secundario" href="https://wa.me/?text=${encodeURIComponent(`Tu garantía de alquiler está lista en Fidedigno. Revísala y deposita aquí: ${link}`)}" target="_blank" rel="noopener">Enviar por WhatsApp</a>
      </div>
      <p class="status" aria-live="polite"></p>
    </div>`;
  const st = $<HTMLElement>(".status", caja);
  $("[data-copiar]", caja).addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(link);
      estado(st, "Link copiado", "ok");
    } catch {
      estado(st, "No se pudo copiar. Selecciona el link y cópialo a mano.", "error");
    }
  });
}

$<HTMLFormElement>("#form-crear").addEventListener("submit", (ev) => {
  ev.preventDefault();
  const f = new FormData(ev.target as HTMLFormElement);
  const el = $("#crear-estado");
  const enviar = $<HTMLButtonElement>("#form-crear button[type=submit]");
  void accion(el, "Creando la garantía", async () => {
    const dueno = cuenta();
    if (!dueno) throw new Error("Conecta una billetera primero.");
    if (!CONFIG.penSac) throw new Error("La app no está bien configurada.");
    const renta = aUnidades(String(f.get("renta")));
    const meses = BigInt(String(f.get("meses")));
    if (renta * meses < MIN_MONTO) {
      throw new Error(`La garantía debe ser de al menos ${soles(MIN_MONTO)}. Con esa renta da ${soles(renta * meses)}.`);
    }
    const plazos = PLAZOS[String(f.get("plazos")) as keyof typeof PLAZOS];
    if (!plazos) throw new Error("Elige los plazos.");
    const piso = await minPlazo().catch(() => MIN_PLAZO);
    if ([plazos.reclamo, plazos.respuesta, plazos.arbitro].some((p) => p < piso)) {
      throw new Error(`Este despliegue exige plazos de al menos ${duracion(piso)}. Elige plazos más largos.`);
    }
    const arbitro = String(f.get("arbitro") ?? "").trim();
    if (!arbitro) {
      ($<HTMLDetailsElement>("#form-crear details.mas")).open = true;
      campoArbitro.focus();
      throw new Error("Falta la cuenta del árbitro.");
    }
    const contrato = [...($<HTMLInputElement>("#form-crear input[name=contrato]").files ?? [])];
    const fotos = [...($<HTMLInputElement>("#form-crear input[name=acta]").files ?? [])];
    const actaJson = actaArchivo(checklistEntrada, "acta-entrada.json");
    const acta = [...fotos, actaJson];
    const fin_contrato = finDelDia(String(f.get("fin")));
    const id = await escribir<bigint>("crear", {
      dueno,
      terminos: {
        inquilino: String(f.get("inquilino")).trim(),
        arbitro,
        token: CONFIG.penSac,
        renta,
        monto: renta * meses,
        fin_contrato,
        plazos,
        hash_contrato: Buffer.from(
          await huella(contrato, `Sin contrato adjunto. Renta ${renta}, ${meses} rentas, fin ${fin_contrato}.`),
        ),
        acta_entrada: Buffer.from(await hashArchivos(acta)),
      },
    });
    location.hash = `g=${id}`;
    mostrarTab("ver");
    $<HTMLInputElement>("#form-buscar input[name=id]").value = String(id);
    await cargar(id);
    if (fotos.length) descargar(actaJson);
    return `Garantía N.º ${id} creada. Ahora envíale el link al inquilino.`;
  }, [enviar]);
});

// ---------- Ver ----------

let idActual: bigint | undefined;
let reloj: number | undefined;

let pedido = 0; // para descartar respuestas viejas si se buscan números seguidos

$<HTMLFormElement>("#form-buscar").addEventListener("submit", (ev) => {
  ev.preventDefault();
  const el = $("#ver-estado");
  try {
    const valor = String(new FormData(ev.target as HTMLFormElement).get("id") ?? "").trim();
    if (!/^\d+$/.test(valor)) throw new Error("Escribe solo el número de la garantía (por ejemplo, 1).");
    estado($("#accion-estado"), "");
    void cargar(BigInt(valor));
  } catch (e) {
    estado(el, mensajeDeError(e), "error");
  }
});

async function cargar(id: bigint): Promise<void> {
  idActual = id;
  const mio = ++pedido;
  const el = $("#ver-estado");
  try {
    const opcional = <T,>(p: Promise<T>) => p.catch(() => undefined);
    const [g, acuerdo, salida, prorroga] = await Promise.all([
      leer<Garantia>("obtener", { id }),
      opcional(leer<Acuerdo>("acuerdo", { id })),
      opcional(leer<SalidaPropuesta>("salida_propuesta", { id })),
      opcional(leer<Prorroga>("prorroga", { id })),
    ]);
    if (mio !== pedido) return;
    const [histInq, histDueno] = await Promise.all([
      opcional(leer<Historial>("historial", { cuenta: g.terminos.inquilino })),
      opcional(leer<Historial>("historial", { cuenta: g.dueno })),
    ]);
    if (mio !== pedido) return;
    pintar(id, g, { acuerdo, salida, prorroga, histInq, histDueno });
    estado(el, "");
    void revisarRetirable();
  } catch (e) {
    if (mio !== pedido) return;
    if (reloj) clearInterval(reloj);
    $("#detalle").innerHTML = "";
    estado(el, mensajeDeError(e), "error");
  }
}

/** Abre la garantía del link (#g=4): es lo que recibe el inquilino. */
function abrirDesdeLink(): void {
  const m = /^#g=(\d+)$/.exec(location.hash);
  if (!m) return;
  const id = BigInt(m[1]!);
  if (id === idActual) return;
  mostrarTab("ver");
  $<HTMLInputElement>("#form-buscar input[name=id]").value = String(id);
  void cargar(id);
  $("#app").scrollIntoView({ block: "start" });
}
window.addEventListener("hashchange", abrirDesdeLink);
abrirDesdeLink();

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
const fechaHora = (s: bigint) =>
  new Date(Number(s) * 1000).toLocaleString("es-PE", { dateStyle: "short", timeStyle: "short" });

function textoHistorial(h: Historial | undefined, rol: "inquilino" | "propietario"): string {
  if (!h) return "sin datos";
  if (rol === "inquilino") {
    if (h.como_inquilino === 0) return "todavía sin garantías cerradas como inquilino";
    return `${h.como_inquilino} garantía(s) cerrada(s) como inquilino, ${h.devueltas_completas} devuelta(s) completa(s), ${h.disputas} con disputa`;
  }
  if (h.como_dueno === 0) return "todavía sin garantías cerradas como propietario";
  return `${h.como_dueno} garantía(s) cerrada(s) como propietario, reclamó en ${h.con_reclamo}, ${h.disputas} con disputa`;
}

function pintar(id: bigint, g: Garantia, x: Extra): void {
  const { acuerdo } = x;
  const yo = cuenta();
  const t = g.terminos;
  const soyDueno = yo === g.dueno;
  const soyInquilino = yo === t.inquilino;
  const soyArbitro = yo === t.arbitro;
  const rol = soyDueno ? "propietario" : soyInquilino ? "inquilino" : soyArbitro ? "árbitro" : "observador";
  const tag = g.estado.tag;
  // El link para el inquilino se muestra al propietario mientras falta el depósito.
  mostrarCompartir(tag === "Creada" && soyDueno ? id : undefined);

  let plazo:{ texto: string; desde: bigint; dur: bigint } | undefined;
  if (tag === "EnSalida") plazo = { texto: "Plazo de reclamo del propietario", desde: g.salida_en, dur: t.plazos.reclamo };
  if (tag === "Reclamada") plazo = { texto: "Plazo del inquilino para responder", desde: g.reclamo_en, dur: t.plazos.respuesta };
  if (tag === "EnDisputa") plazo = { texto: "Plazo del árbitro", desde: g.disputa_en, dur: t.plazos.arbitro };

  const rubros = g.rubros
    .map((r: Rubro) => `<li>${CONCEPTOS[r.concepto.tag]} · ${soles(r.monto)} <code title="huella de la prueba">${hex(r.prueba).slice(0, 12)}…</code></li>`)
    .join("");

  $("#detalle").innerHTML = `
    <article class="card">
      <h3>Garantía N.º ${id} <span class="pill">${ESTADO_PILL[tag]}</span></h3>
      <p><strong>${ESTADOS[tag]}</strong></p>
      ${tag === "Reclamada" ? avisoReclamo(g, soyInquilino) : ""}
      ${plazo ? `<p class="reloj" id="reloj">${plazo.texto} · …</p>` : ""}
      <dl>
        <dt>Fin del contrato</dt><dd>${fecha(t.fin_contrato)}</dd>
        <dt>Monto</dt><dd>${soles(t.monto)} (${rentas(t.monto, t.renta)} de ${soles(t.renta)})</dd>
        <dt>Guardado hoy</dt><dd>${soles(g.saldo)}</dd>
        <dt>Pagado al propietario</dt><dd>${soles(g.pagado_dueno)}</dd>
        <dt>Devuelto al inquilino</dt><dd>${soles(g.devuelto_inquilino)}</dd>
        <dt>Propietario</dt><dd><code>${corta(g.dueno)}</code></dd>
        <dt>Inquilino</dt><dd><code>${corta(t.inquilino)}</code></dd>
        <dt>Árbitro</dt><dd><code>${corta(t.arbitro)}</code></dd>
        <dt>Huella del contrato</dt><dd><code>${hex(t.hash_contrato).slice(0, 16)}…</code></dd>
        <dt>Huella del acta de entrada</dt><dd><code>${hex(t.acta_entrada).slice(0, 16)}…</code></dd>
        ${g.acta_salida ? `<dt>Huella del acta de salida</dt><dd><code>${hex(g.acta_salida).slice(0, 16)}…</code></dd>` : ""}
        ${tag === "Cerrada" && g.hash_cierre ? `<dt>Huella del laudo o acuerdo</dt><dd><code title="${hex(g.hash_cierre)}">${hex(g.hash_cierre).slice(0, 16)}…</code></dd>` : ""}
      </dl>
      ${rubros ? `<p><strong>Reclamo por ${soles(g.reclamado)}</strong></p><ul>${rubros}</ul>` : ""}
      ${x.salida ? `<p class="aviso">Salida anticipada propuesta por ${x.salida.propone === g.dueno ? "el propietario" : "el inquilino"}. Falta que la otra parte la confirme, y hasta entonces no corre ningún plazo.${venceTexto(x.salida.en, t)}</p>` : ""}
      ${x.prorroga ? `<p class="aviso">Prórroga propuesta por ${x.prorroga.propone === g.dueno ? "el propietario" : "el inquilino"} hasta el ${fecha(x.prorroga.nuevo_fin)}. Falta que la otra parte la apruebe.${venceTexto(x.prorroga.en, t)}</p>` : ""}
      <div class="historial">
        <p><strong>Historial verificable</strong> <span class="muted">(lo lleva el contrato, sin datos personales)</span></p>
        <ul>
          <li>Inquilino · ${textoHistorial(x.histInq, "inquilino")}</li>
          <li>Propietario · ${textoHistorial(x.histDueno, "propietario")}</li>
        </ul>
      </div>
      ${acuerdo ? `<p class="aviso">Acuerdo propuesto por ${acuerdo.propone === g.dueno ? "el propietario" : "el inquilino"}, con ${soles(acuerdo.al_dueno)} para el propietario y el resto para el inquilino.</p>` : ""}
      <p class="muted">Estás viendo como <strong>${rol}</strong>.</p>
      <div id="acciones"></div>
    </article>`;

  if (reloj) clearInterval(reloj);
  if (plazo) {
    const p = plazo;
    // Si el plazo vence mientras la página está abierta, se recarga una sola vez
    // para que aparezcan las acciones nuevas.
    let corriendo = vence(p.desde, p.dur).falta > 0;
    const tick = () => {
      const v = vence(p.desde, p.dur);
      const r = document.getElementById("reloj");
      if (r) r.textContent = `${p.texto} · ${cuentaRegresiva(v.falta)} (vence ${v.fecha.toLocaleString("es-PE")})`;
      if (v.falta <= 0) {
        clearInterval(reloj);
        if (corriendo) {
          corriendo = false;
          void cargar(id);
        }
      }
    };
    tick();
    if (corriendo) reloj = window.setInterval(tick, 1000);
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
  const ocupar = () => [...cont.querySelectorAll<HTMLElement>("button")];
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
      accion(
        st(),
        texto,
        async () => {
          await fn();
          await cargar(id);
        },
        ocupar(),
      ),
    );
    cont.append(b);
  };
  const archivo = (texto: string, multiple = true): HTMLInputElement => {
    const l = document.createElement("label");
    l.className = "file";
    l.textContent = texto;
    const i = document.createElement("input");
    i.setAttribute("aria-label", texto);
    i.type = "file";
    i.multiple = multiple;
    l.append(i);
    cont.append(l);
    return i;
  };
  const hashDe = async (i: HTMLInputElement) => Buffer.from(await hashArchivos(i.files ?? []));

  if (tag === "Creada" && r.soyInquilino) {
    cont.append(resumenTerminos(t));
    // Comprobar el acta es opcional: la huella ya queda en los términos que firma.
    const det = document.createElement("details");
    det.innerHTML = `<summary>Comprobar las fotos del acta de entrada (opcional)</summary>`;
    cont.append(det);
    const acta = archivo("Las fotos del acta y el archivo acta-entrada.json que te envió el propietario");
    det.append(acta.parentElement!);
    const res = document.createElement("p");
    res.className = "status";
    res.setAttribute("aria-live", "polite");
    det.append(res);
    acta.addEventListener("change", async () => {
      if (!acta.files?.length) return;
      const ok = hex(await hashDe(acta)) === hex(t.acta_entrada);
      estado(res, ok ? "Coincide con el acta que firmó el propietario." : "No coincide. Pídele al propietario las mismas fotos y el mismo archivo.", ok ? "ok" : "error");
    });
    // Se firman los términos completos, tal cual están en la cadena.
    boton(`Depositar ${soles(t.monto)}`, () => escribir("depositar", { id, terminos: t }), "grande");
  }
  if (tag === "Creada" && r.soyDueno) {
    boton("Cancelar garantía", () => escribir("cancelar", { id }), "secondary");
  }
  if (tag === "Activa" && (r.soyDueno || r.soyInquilino)) {
    const det = document.createElement("details");
    det.innerHTML = `<summary>Checklist del acta de salida (compárala con la de entrada)</summary>`;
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
      nota.textContent = `Antes del fin del contrato (${fecha(t.fin_contrato)}) la salida necesita las dos firmas. Así nadie puede terminar el alquiler a espaldas del otro.`;
      cont.append(nota);
    }
    const sal = x.salida;
    if (sal && sal.propone !== yo) {
      boton("Confirmar la salida y firmar la misma acta", () =>
        escribir("confirmar_salida", { id, por: yo, acta: sal.acta }),
      );
    }
    const pror = x.prorroga;
    if (pror && pror.propone !== yo) {
      boton(`Aceptar la prórroga hasta el ${fecha(pror.nuevo_fin)}`, () =>
        escribir("aceptar_prorroga", { id, por: yo, nuevo_fin: pror.nuevo_fin }),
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
        if (!nuevoFin.value) throw new Error("Elige la nueva fecha de fin.");
        await escribir("proponer_prorroga", { id, por: yo, nuevo_fin: finDelDia(nuevoFin.value) });
      },
      "secondary",
    );
  }
  if (tag === "EnSalida") {
    const vencida = ahora > g.salida_en + t.plazos.reclamo;
    if (r.soyDueno && !vencida) {
      boton("Dar conformidad y devolver todo ya", () => escribir("dar_conformidad", { id }));
      formReclamo(cont, id, g);
    }
    if (vencida) boton("Devolver la garantía al inquilino (venció el plazo de reclamo)", () => escribir("devolver_sin_reclamo", { id }));
  }
  if (tag === "Reclamada") {
    const vencida = ahora > g.reclamo_en + t.plazos.respuesta;
    if (r.soyInquilino && !vencida) {
      boton("Aceptar el reclamo", () => escribir("aceptar_reclamo", { id }));
      boton("Disputar el reclamo", () => escribir("disputar", { id }), "secondary");
    }
    if (r.soyDueno && !vencida) cont.append(whatsappReclamo(id, g));
    if (vencida) boton("Ejecutar el reclamo (el inquilino no respondió)", () => escribir("ejecutar_reclamo_firme", { id }));
  }
  if (tag === "EnDisputa") {
    const vencida = ahora > g.disputa_en + t.plazos.arbitro;
    if (r.soyArbitro && !vencida) {
      const monto = document.createElement("input");
      monto.placeholder = `Monto al propietario (S/, máximo ${soles(g.reclamado)})`;
      monto.inputMode = "decimal";
      monto.setAttribute("aria-label", "Monto al propietario en soles");
      cont.append(monto);
      const laudo = archivo("Laudo firmado (PDF)", false);
      boton("Emitir laudo", async () => {
        await escribir("laudar", { id, al_dueno: aUnidades(monto.value), hash_laudo: await hashDe(laudo) });
      });
    }
    if (vencida) boton("Devolver todo al inquilino (el árbitro no decidió)", () => escribir("liquidar_sin_laudo", { id }));
  }
  // El inquilino ya no puede proponer un acuerdo si venció su plazo de respuesta (FueraDePlazo).
  const plazoInquilinoVencido = tag === "Reclamada" && r.soyInquilino && ahora > g.reclamo_en + t.plazos.respuesta;
  if ((tag === "Reclamada" || tag === "EnDisputa") && (r.soyDueno || r.soyInquilino) && !plazoInquilinoVencido) {
    if (acuerdo && acuerdo.propone !== yo) {
      boton(`Aceptar el acuerdo (${soles(acuerdo.al_dueno)} al propietario)`, () =>
        escribir("aceptar_acuerdo", { id, por: yo, al_dueno: acuerdo.al_dueno, hash: acuerdo.hash }),
      );
    }
    const det = document.createElement("details");
    det.innerHTML = `<summary>Proponer un acuerdo (por ejemplo, lo firmado en la conciliación gratuita del MINJUS)</summary>`;
    const monto = document.createElement("input");
    monto.placeholder = `Monto al propietario (S/, máximo ${soles(g.saldo)})`;
    monto.inputMode = "decimal";
    monto.setAttribute("aria-label", "Monto al propietario en soles");
    det.append(monto);
    cont.append(det);
    const doc = archivo("Acta de conciliación o documento del acuerdo", false);
    det.append(doc.parentElement!);
    boton("Proponer acuerdo", async () => {
      await escribir("proponer_acuerdo", { id, por: yo, al_dueno: aUnidades(monto.value), hash: await hashDe(doc) });
    }, "secondary");
  }
  if (!cont.children.length && tag !== "Cerrada" && tag !== "Cancelada") {
    cont.innerHTML = `<p class="muted">No hay firmas pendientes para tu cuenta. Igual puedes renovar el almacenamiento de esta garantía en la red, algo que cualquiera puede hacer.</p>`;
  }
  if (tag !== "Cerrada" && tag !== "Cancelada") {
    boton("Renovar almacenamiento en la red", () => escribir("extender", { id }), "secondary renovar");
  }
}

/** Aviso grande del plazo que tiene el inquilino para responder un reclamo. */
function avisoReclamo(g: Garantia, soyInquilino: boolean): string {
  const v = vence(g.reclamo_en, g.terminos.plazos.respuesta);
  const cuando = v.fecha.toLocaleString("es-PE", { dateStyle: "long", timeStyle: "short" });
  if (v.falta <= 0) {
    return `<div class="alerta"><strong>Venció el plazo para responder el reclamo.</strong> Ya se puede cobrar lo reclamado.</div>`;
  }
  const quien = soyInquilino ? "Tienes" : "El inquilino tiene";
  return `
    <div class="alerta">
      <strong>${quien} ${cuentaRegresiva(v.falta)} para responder el reclamo de ${soles(g.reclamado)}.</strong>
      <span>Vence el ${esc(cuando)}</span>
      <span>${soyInquilino ? "Si no estás de acuerdo, toca «Disputar el reclamo» y decide el árbitro. " : ""}Si nadie responde a tiempo, lo reclamado se le paga al propietario.</span>
    </div>`;
}

/** Link de WhatsApp para avisarle al inquilino que hay un reclamo. */
function whatsappReclamo(id: bigint, g: Garantia): HTMLAnchorElement {
  const v = vence(g.reclamo_en, g.terminos.plazos.respuesta);
  const cuando = v.fecha.toLocaleString("es-PE", { dateStyle: "long", timeStyle: "short" });
  const texto =
    `Hola, hice un reclamo de ${soles(g.reclamado)} sobre tu garantía de alquiler N.º ${id} en Fidedigno. ` +
    `Tienes hasta el ${cuando} para aceptarlo o disputarlo. Si no respondes, se cobra lo reclamado. ` +
    `Revísalo aquí: ${linkDe(id)}`;
  const a = document.createElement("a");
  a.className = "boton secundario";
  a.href = `https://wa.me/?text=${encodeURIComponent(texto)}`;
  a.target = "_blank";
  a.rel = "noopener";
  a.textContent = "Avisar al inquilino por WhatsApp";
  return a;
}

/** Cuándo vence una propuesta de salida o de prórroga (como en el contrato). */
function venceTexto(en: bigint | undefined, t: Terminos): string {
  if (en === undefined) return "";
  const vigencia = t.plazos.respuesta > 86_400n ? t.plazos.respuesta : 86_400n;
  return ` Si nadie la acepta, vence el ${fechaHora(en + vigencia)}.`;
}

/** Lo que firma el inquilino al depositar, en palabras. */
function resumenTerminos(t: Terminos): HTMLElement {
  const div = document.createElement("div");
  div.className = "terminos";
  const corto = [t.plazos.reclamo, t.plazos.respuesta, t.plazos.arbitro].some((x) => x < 48n * 3600n);
  div.innerHTML = `
    <p><strong>Antes de depositar, revisa lo que firmas.</strong></p>
    <dl>
      <dt>Monto a depositar</dt><dd>${soles(t.monto)}</dd>
      <dt>Renta mensual</dt><dd>${soles(t.renta)}</dd>
      <dt>Fin del contrato</dt><dd>${fecha(t.fin_contrato)}</dd>
      <dt>Plazo del propietario para reclamar</dt><dd>${duracion(t.plazos.reclamo)}</dd>
      <dt>Plazo del inquilino para responder</dt><dd>${duracion(t.plazos.respuesta)}</dd>
      <dt>Plazo del árbitro para decidir</dt><dd>${duracion(t.plazos.arbitro)}</dd>
      <dt>Cuenta del árbitro</dt><dd><code>${esc(t.arbitro)}</code></dd>
    </dl>
    ${corto ? `<p class="aviso">Ojo, hay plazos de menos de 48 horas. Eso solo tiene sentido en una demostración. En producción el contrato exigiría al menos ${duracion(MIN_PLAZO_PRODUCCION)}.</p>` : ""}`;
  return div;
}

function formReclamo(cont: HTMLElement, id: bigint, g: Garantia): void {
  const det = document.createElement("details");
  det.innerHTML = `
    <summary>Reclamar (solo por renta impaga, servicios, daños o limpieza, con prueba)</summary>
    <p class="muted">Lo que no reclames regresa al inquilino de inmediato.</p>
    <p class="aviso"><strong>El desgaste normal por uso no se cobra.</strong> Daños y limpieza se comparan con el acta de entrada, y la prueba (fotos, boletas, presupuestos) no puede contradecirla.</p>
    <div class="rubros"></div>
    <button type="button" class="secondary" data-mas>+ Agregar otro concepto</button>
    <button type="button" data-enviar>Firmar y reclamar</button>`;
  cont.append(det);
  const lista = $(".rubros", det);
  const agregar = () => {
    const fila = document.createElement("div");
    fila.className = "rubro";
    fila.innerHTML = `
      <select aria-label="Concepto">${Object.entries(CONCEPTOS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select>
      <input inputmode="decimal" placeholder="Monto S/" aria-label="Monto en soles" />
      <input type="file" multiple title="Prueba" aria-label="Prueba (fotos, boletas o presupuestos)" />`;
    lista.append(fila);
  };
  agregar();
  $("[data-mas]", det).addEventListener("click", agregar);
  const enviar = $<HTMLButtonElement>("[data-enviar]", det);
  enviar.addEventListener("click", () =>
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
    }, [...cont.querySelectorAll<HTMLElement>("button")]),
  );
}

// ---------- Cláusula ----------

const CLAUSULA = `CLÁUSULA ARBITRAL Y DE GARANTÍA

1. La garantía de S/ [monto] se deposita en el contrato de Stellar [id del contrato], garantía N.º [número], y se rige por sus reglas. Habrá devolución total si el arrendador no reclama dentro de [plazo] desde el acta de salida. Solo se admiten descuentos por renta impaga, servicios impagos, daños o limpieza, con prueba y comparados con el acta de entrada, sin cobrar el desgaste normal. Lo no reclamado se devuelve de inmediato.

2. Toda controversia sobre la garantía que no se resuelva por acuerdo de las partes se someterá a arbitraje de derecho, administrado por el Centro de Arbitraje Popular "Arbitra Perú" del Ministerio de Justicia y Derechos Humanos, conforme a su reglamento, ante un árbitro único designado de común acuerdo por las partes o, a falta de acuerdo, por el Centro.

3. Las partes designan como cuenta del árbitro en el contrato de Stellar a [cuenta G...]. El laudo se ejecutará en dicho contrato.`;

$("#clausula").textContent = CLAUSULA;
$("#btn-copiar").addEventListener("click", async () => {
  const el = $("#copiado");
  try {
    await navigator.clipboard.writeText(CLAUSULA);
    estado(el, "Copiado", "ok");
    window.setTimeout(() => estado(el, ""), 2500);
  } catch {
    estado(el, "No se pudo copiar. Selecciona el texto y cópialo a mano.", "error");
  }
});

