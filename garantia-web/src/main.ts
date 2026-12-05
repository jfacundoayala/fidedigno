// Pantallas de la app: conectar, mis garantías, nueva garantía y detalle.
// Un solo botón principal por estado; lo raro va en "Más opciones".

import "./polyfill.ts";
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
  cambiarRolDemo,
  conectar,
  cuenta,
  direccionDemo,
  hayDemoGuardada,
  iniciarDemo,
  modoDemo,
  rolDemoActivo,
  salirDemo,
  ultimoHash,
  urlTx,
  escribir,
  fondearCuenta,
  hashArchivos,
  hex,
  iniciarBilleteras,
  leer,
  mensajeDeError,
  pedirPen,
  revisarCuenta,
  saldoPen,
  soles,
  type Acuerdo,
  type ConceptoTag,
  type EstadoTag,
  type Garantia,
  type Historial,
  type Prorroga,
  type Rubro,
  type SalidaPropuesta,
  type Terminos,
} from "./chain.ts";
import { accionesDisponibles, paso, rolDe, siguienteAccion, type AccionId, type Rol } from "./flujo.ts";
import { crearBoveda, type Boveda } from "./boveda.ts";
import { ROLES_DEMO, etiquetaRol, type RolDemo } from "./demo.ts";
import { cuentaCorta, turnoDe, vistaBoveda, type DeQuien, type Fase } from "./vista.ts";

const MIN = 60n;
const DIA = 86_400n;
const PLAZOS = {
  demo: { reclamo: 3n * MIN, respuesta: 3n * MIN, arbitro: 3n * MIN },
  real: { reclamo: 5n * DIA, respuesta: 7n * DIA, arbitro: 30n * DIA },
};

const ESTADOS: Record<EstadoTag, string> = {
  Creada: "Falta que el inquilino deposite la garantía.",
  Activa: "La garantía está guardada en la bóveda mientras dure el alquiler.",
  EnSalida: "Se entregó el inmueble. El propietario tiene un plazo para revisarlo y reclamar.",
  Reclamada: "El propietario hizo un reclamo con pruebas. El inquilino puede aceptarlo o disputarlo.",
  EnDisputa: "Hay una disputa. La decide el árbitro, o las partes pueden llegar a un acuerdo.",
  Cerrada: "La garantía ya se pagó.",
  Cancelada: "Se canceló antes del depósito.",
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

const ROL_TEXTO: Record<Rol, string> = {
  propietario: "Propietario",
  inquilino: "Inquilino",
  árbitro: "Árbitro",
  observador: "Observador",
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

/**
 * Fotos del acta (opcionales) más un checklist por ambiente. El checklist solo
 * entra en la huella si la persona lo abrió.
 */
function bloqueActa(rotulo: string, nombreJson: string, tituloChecklist: string) {
  const l = document.createElement("label");
  l.className = "file";
  l.textContent = rotulo;
  const fotos = document.createElement("input");
  fotos.type = "file";
  fotos.multiple = true;
  fotos.setAttribute("aria-label", rotulo);
  l.append(fotos);
  const det = document.createElement("details");
  det.innerHTML = `<summary>Checklist por ambiente (opcional)</summary>`;
  const lista = checklist(tituloChecklist);
  det.append(lista);
  return {
    elementos: [l, det] as HTMLElement[],
    async recoger(): Promise<{ archivos: File[]; json?: File }> {
      const archivos = [...(fotos.files ?? [])];
      let json: File | undefined;
      if (det.open) {
        json = actaArchivo(lista, nombreJson);
        archivos.push(json);
      }
      return { archivos, json };
    },
  };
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

const fecha = (s: bigint) => new Date(Number(s) * 1000).toLocaleDateString("es-PE");
const fechaHora = (s: bigint) =>
  new Date(Number(s) * 1000).toLocaleString("es-PE", { dateStyle: "short", timeStyle: "short" });
const ahoraSeg = () => BigInt(Math.floor(Date.now() / 1000));

function cuentaRegresiva(ms: number): string {
  if (ms <= 0) return "venció";
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86_400);
  const h = Math.floor((s % 86_400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return d > 0 ? `${d} d ${h} h ${m} min` : `${h} h ${m} min ${ss} s`;
}

const reducido = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Aviso de éxito con link a la transacción en stellar.expert. */
function avisoExito(texto: string, hash?: string): void {
  const cont = $("#toasts");
  const t = document.createElement("div");
  t.className = "toast";
  t.innerHTML = `
    <svg class="toast-check" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10.5" /><path d="M7 12.5l3.2 3.2L17 9" /></svg>
    <div class="toast-txt">
      <p>${esc(texto)}</p>
      ${hash ? `<a href="${urlTx(hash)}" target="_blank" rel="noopener">Ver la transacción en stellar.expert</a>` : ""}
    </div>
    <button type="button" class="toast-x" aria-label="Cerrar aviso">×</button>`;
  const quitar = () => {
    t.classList.add("sale");
    window.setTimeout(() => t.remove(), reducido() ? 0 : 250);
  };
  $(".toast-x", t).addEventListener("click", quitar);
  cont.append(t);
  window.setTimeout(quitar, 12_000);
}

/**
 * Corre una acción con un mensaje de estado y maneja el error.
 * Deshabilita `bloquear` mientras se firma y envía, para evitar el doble envío.
 * `activo` es el botón que se pulsó: muestra el indicador de carga.
 * Si `fn` devuelve un texto, se muestra en lugar del "Listo" genérico.
 */
async function accion(
  el: HTMLElement,
  texto: string,
  fn: () => Promise<string | void>,
  bloquear: HTMLElement[] = [],
  activo?: HTMLElement,
): Promise<void> {
  const prev = bloquear.map((b) => b.hasAttribute("disabled"));
  const poner = (v: boolean) =>
    bloquear.forEach((b, i) => {
      if (v) b.setAttribute("disabled", "");
      else if (!prev[i]) b.removeAttribute("disabled");
    });
  poner(true);
  activo?.classList.add("cargando");
  const h0 = ultimoHash();
  estado(el, `${texto}…${modoDemo() ? "" : " Revisa tu billetera."}`);
  const firmada = () => estado(el, "Firmada. Esperando que la red la confirme…");
  window.addEventListener("fidedigno:firmada", firmada);
  try {
    const msg = await fn();
    estado(el, msg || "Listo, ya quedó confirmado en la red.", "ok");
    const h1 = ultimoHash();
    if (h1 && h1 !== h0) avisoExito(msg || `${texto}: listo, confirmado en la red.`, h1);
  } catch (e) {
    estado(el, mensajeDeError(e), "error");
  } finally {
    window.removeEventListener("fidedigno:firmada", firmada);
    activo?.classList.remove("cargando");
    poner(false);
  }
}

// ---------- Pantallas y ruta ----------

type Pantalla = "conectar" | "inicio" | "nueva" | "detalle";
const PANTALLAS: Pantalla[] = ["conectar", "inicio", "nueva", "detalle"];
let pantallaActual: Pantalla | undefined;

function mostrar(p: Pantalla): void {
  const heroOculto = $("#hero").hidden;
  $("#hero").hidden = true;
  $("#app").hidden = false;
  if (!heroOculto) sincronizarHistoria();
  for (const x of PANTALLAS) $(`#pantalla-${x}`).hidden = x !== p;
  if (p === pantallaActual) return;
  pantallaActual = p;
  window.scrollTo({ top: 0 });
  // Al cambiar de pantalla, el foco va al título (lectores de pantalla y teclado).
  $(`#pantalla-${p} h2`).focus({ preventScroll: true });
}

// ---------- 1 · Conectar = listo ----------

/** Cuentas que ya tienen cuenta en Testnet, línea de PEN y saldo. */
const preparadas = new Set<string>();
let preparando = false;

const estaLista = () => {
  const a = cuenta();
  return !!a && preparadas.has(a);
};
const revisaBilletera = () => (modoDemo() ? "" : " Revisa tu billetera.");

type PasoPrep = "cuenta" | "pen" | "saldo";
type EstadoPaso = "pendiente" | "trabajando" | "ok" | "error";

function marcar(p: PasoPrep, e: EstadoPaso): void {
  const li = $(`#prep-lista li[data-paso="${p}"]`);
  li.dataset.estado = e;
  $(".icono-paso", li).textContent = { pendiente: "○", trabajando: "…", ok: "✓", error: "✕" }[e];
  $(".sr-only", li).textContent = { pendiente: "pendiente", trabajando: "en curso", ok: "listo", error: "con error" }[e];
}

function pintarConectar(): void {
  const b = $<HTMLButtonElement>("#btn-conectar");
  const demo = modoDemo();
  b.textContent = demo
    ? preparando
      ? "Preparando…"
      : "Reintentar la preparación"
    : !cuenta()
      ? "Conectar billetera"
      : preparando
        ? "Preparando…"
        : "Preparar mi cuenta";
  $("#btn-demo2").hidden = demo;
  if (!preparando || !demo) {
    $("#t-conectar").textContent = demo ? "Preparando la demo" : "Conecta tu billetera";
    $("#texto-conectar").textContent = demo
      ? "Creamos dos cuentas de prueba, Propietario e Inquilino, y las dejamos listas con soles de prueba. Dura unos segundos."
      : "Usa tu billetera de Stellar en Testnet (Freighter, xBull, Albedo, LOBSTR…). Al conectarla, dejamos todo listo por ti. Si prefieres, prueba sin billetera.";
  }
}

/** Corre solo lo que falta: Friendbot, línea de confianza del PEN y soles de prueba. Devuelve si quedó lista. */
async function preparar(a: string, navegar = true, titulo = "Preparando tu cuenta"): Promise<boolean> {
  if (preparando) return false;
  preparando = true;
  const b = $<HTMLButtonElement>("#btn-conectar");
  const el = $("#prep-estado");
  let enCurso: PasoPrep = "cuenta";
  let ok = false;
  for (const p of ["cuenta", "pen", "saldo"] as const) marcar(p, "pendiente");
  ruta();
  pintarConectar();
  try {
    await accion(
      el,
      titulo,
      async () => {
        try {
          enCurso = "cuenta";
          marcar("cuenta", "trabajando");
          let est = await revisarCuenta(a);
          if (!est.existe) {
            estado(el, "Creando la cuenta de prueba…");
            await fondearCuenta(a);
            est = await revisarCuenta(a);
          }
          marcar("cuenta", "ok");

          enCurso = "pen";
          marcar("pen", "trabajando");
          if (est.saldo === undefined) {
            estado(el, `Habilitando los soles de prueba…${revisaBilletera()}`);
            await agregarPen();
            est = await revisarCuenta(a);
          }
          marcar("pen", "ok");

          enCurso = "saldo";
          marcar("saldo", "trabajando");
          if (!est.saldo || est.saldo <= 0n) {
            estado(el, `Pidiendo 10,000 soles de prueba…${revisaBilletera()}`);
            await pedirPen();
          }
          marcar("saldo", "ok");
        } catch (e) {
          marcar(enCurso, "error");
          throw e;
        }
        preparadas.add(a);
        ok = true;
        if (navegar) window.setTimeout(() => ruta(true), 700);
        return "Listo: cuenta y soles de prueba.";
      },
      [b],
    );
  } finally {
    preparando = false;
    pintarConectar();
  }
  return ok;
}

$("#btn-conectar").addEventListener("click", () => {
  if (modoDemo()) {
    void prepararDemo();
    return;
  }
  const a = cuenta();
  if (!a) void conectar();
  else void preparar(a);
});

/** Conectar billetera desde cualquier botón: si había demo, se sale de ella primero. */
function conectarBilletera(): void {
  if (modoDemo()) {
    salirDemo();
    pintarBarraDemo();
  }
  ruta();
  void conectar();
}

alCambiarCuenta((a) => {
  pintarBarraDemo();
  if (!a) {
    // Al cargar, el kit avisa "sin cuenta": la portada se queda hasta que la persona pulse un botón.
    if (!$("#app").hidden) ruta(true);
    return;
  }
  if (preparadas.has(a)) {
    ruta(true);
    return;
  }
  if (modoDemo()) return; // la demo prepara sus dos cuentas por su cuenta
  void preparar(a);
});

// ---------- Modo demo ----------

const CLAVE_SESION_DEMO = "fidedigno-demo-activa";

/** Prepara las dos cuentas de prueba, una tras otra, y entra a la app. */
async function prepararDemo(): Promise<void> {
  if (preparando) return;
  const inicial: RolDemo = rolDemoActivo() ?? "propietario";
  $("#btn-conectar").setAttribute("disabled", "");
  try {
    for (const [i, rol] of ROLES_DEMO.entries()) {
      cambiarRolDemo(rol, true);
      pintarBarraDemo();
      const a = cuenta();
      if (!a || preparadas.has(a)) continue;
      $("#t-conectar").textContent = `Preparando al ${etiquetaRol(rol)} (${i + 1} de ${ROLES_DEMO.length})`;
      $("#btn-conectar").removeAttribute("disabled");
      const ok = await preparar(a, false, `Preparando al ${etiquetaRol(rol)}`);
      $("#btn-conectar").setAttribute("disabled", "");
      if (!ok) {
        cambiarRolDemo(inicial, true);
        return;
      }
    }
    cambiarRolDemo(inicial, true);
    pintarBarraDemo();
    ruta(true);
  } finally {
    $("#btn-conectar").removeAttribute("disabled");
    pintarConectar();
  }
}

async function empezarDemo(nueva = false): Promise<void> {
  const botones = [$<HTMLButtonElement>("#btn-demo"), $<HTMLButtonElement>("#btn-demo2")];
  const textos = botones.map((b) => b.textContent);
  botones.forEach((b) => {
    b.setAttribute("disabled", "");
    b.classList.add("cargando");
  });
  try {
    await iniciarDemo(nueva);
    try {
      sessionStorage.setItem(CLAVE_SESION_DEMO, "1");
    } catch {
      // sin sessionStorage: al recargar la página se vuelve a la portada
    }
    if (nueva) location.hash = "";
    pintarBarraDemo();
    ruta();
    await prepararDemo();
  } catch (e) {
    estado($("#prep-estado"), mensajeDeError(e), "error");
  } finally {
    botones.forEach((b, i) => {
      b.removeAttribute("disabled");
      b.classList.remove("cargando");
      b.textContent = textos[i] ?? "";
    });
  }
}

function salirDeLaDemo(): void {
  try {
    sessionStorage.removeItem(CLAVE_SESION_DEMO);
  } catch {
    // nada
  }
  salirDemo();
  pintarBarraDemo();
  mostrarHero();
}

/** Barra fija: "Viendo como: Propietario | Inquilino" y el aviso de que es una demo. */
function pintarBarraDemo(): void {
  const barra = $("#demo-barra");
  const aviso = $("#demo-aviso");
  if (!modoDemo()) {
    barra.hidden = true;
    aviso.hidden = true;
    barra.replaceChildren();
    aviso.replaceChildren();
    return;
  }
  if (!barra.firstChild) {
    barra.innerHTML = `
      <div class="demo-seg" role="group" aria-label="Viendo como">
        <span class="demo-viendo">Viendo como</span>
        ${ROLES_DEMO.map((r) => `<button type="button" class="demo-rol" data-rol="${r}" aria-pressed="false">${etiquetaRol(r)}</button>`).join("")}
      </div>`;
    barra.querySelectorAll<HTMLButtonElement>(".demo-rol").forEach((b) =>
      b.addEventListener("click", () => {
        if (!preparando) cambiarRolDemo(b.dataset.rol as RolDemo);
      }),
    );
    aviso.innerHTML = `
      <span>Modo demo · Testnet · claves solo en este navegador</span>
      <button type="button" class="enlace" data-acto="nueva">Empezar de cero</button>
      <button type="button" class="enlace" data-acto="salir">Salir de la demo</button>`;
    $("[data-acto=nueva]", aviso).addEventListener("click", () => void empezarDemo(true));
    $("[data-acto=salir]", aviso).addEventListener("click", salirDeLaDemo);
  }
  barra.hidden = false;
  aviso.hidden = false;
  const activo = rolDemoActivo();
  barra.querySelectorAll<HTMLButtonElement>(".demo-rol").forEach((b) => {
    const on = b.dataset.rol === activo;
    b.setAttribute("aria-pressed", String(on));
    b.classList.toggle("on", on);
    if (preparando) b.setAttribute("disabled", "");
    else b.removeAttribute("disabled");
  });
}

$("#btn-demo").addEventListener("click", () => void empezarDemo());
$("#btn-demo2").addEventListener("click", () => void empezarDemo());

// ---------- 2 · Mis garantías ----------

interface Tarjeta {
  id: bigint;
  g: Garantia;
  rol: Rol;
  extra: Extra;
}

interface Extra {
  acuerdo?: Acuerdo;
  salida?: SalidaPropuesta;
  prorroga?: Prorroga;
  histInq?: Historial;
  histDueno?: Historial;
}

const opcional = <T,>(p: Promise<T>) => p.catch(() => undefined);

/** Solo lo que el estado puede tener pendiente (menos llamadas a la red en la lista). */
async function extraDe(id: bigint, g: Garantia): Promise<Extra> {
  const tag = g.estado.tag;
  const [acuerdo, salida, prorroga] = await Promise.all([
    tag === "Reclamada" || tag === "EnDisputa" ? opcional(leer<Acuerdo>("acuerdo", { id })) : undefined,
    tag === "Activa" ? opcional(leer<SalidaPropuesta>("salida_propuesta", { id })) : undefined,
    tag === "Activa" ? opcional(leer<Prorroga>("prorroga", { id })) : undefined,
  ]);
  return { acuerdo, salida, prorroga };
}

/** Las garantías ajenas no cambian nunca de partes: se recuerdan para no volver a leerlas. */
const claveAjenas = (a: string) => `fidedigno:ajenas:${CONFIG.garantia}:${a}`;
function leerAjenas(a: string): Set<string> {
  try {
    return new Set<string>(JSON.parse(localStorage.getItem(claveAjenas(a)) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
}
function guardarAjenas(a: string, s: Set<string>): void {
  try {
    localStorage.setItem(claveAjenas(a), JSON.stringify([...s]));
  } catch {
    // Sin almacenamiento: solo se pierde el ahorro de lecturas.
  }
}

let pedidoInicio = 0;

async function mostrarSaldo(a: string): Promise<void> {
  const el = $("#cuenta");
  try {
    const s = await saldoPen(a);
    estado(el, `Cuenta ${corta(a)} · ${s === undefined ? "todavía sin PEN" : soles(s)}`, "ok");
  } catch {
    estado(el, `Cuenta ${corta(a)}`);
  }
}

function pintarLista(mias: Tarjeta[]): void {
  const ahora = ahoraSeg();
  const orden = [...mias].sort((a, b) => (a.id < b.id ? 1 : a.id > b.id ? -1 : 0));
  $("#lista").innerHTML = orden
    .map(({ id, g, rol, extra }) => {
      const sig = siguienteAccion(g, rol, ahora, extra);
      const tag = g.estado.tag;
      const espera = sig.esperando
        ? `<p class="esperando"${sig.esperando.hasta !== undefined ? ` data-hasta="${sig.esperando.hasta}" data-texto="${esc(sig.esperando.texto)}"` : ""}>${esc(sig.esperando.texto)}</p>`
        : "";
      const boton =
        sig.accion !== "ninguna"
          ? `<a class="boton" href="#g=${id}">${esc(sig.etiqueta)}</a>`
          : `<a class="boton secundario" href="#g=${id}">Ver detalle</a>`;
      return `
      <article class="tarjeta" data-fase="${vistaBoveda(g).fase}">
        <div class="tarjeta-top">
          <a class="tarjeta-titulo" href="#g=${id}">Garantía N.º ${id}</a>
          <span class="pill">${ROL_TEXTO[rol]}</span>
        </div>
        <p class="tarjeta-monto">${soles(g.terminos.monto)}</p>
        <p class="tarjeta-estado"><span class="pill gris">${ESTADO_PILL[tag]}</span> ${esc(ESTADOS[tag])}</p>
        ${espera}
        <div class="row">${boton}</div>
      </article>`;
    })
    .join("");
  ticTac();
}

async function cargarInicio(): Promise<void> {
  const yo = cuenta();
  if (!yo) return;
  const mio = ++pedidoInicio;
  const st = $("#lista-estado");
  estado(st, "Buscando tus garantías…");
  void mostrarSaldo(yo);
  void revisarRetirable();
  try {
    const total = await leer<bigint>("total");
    if (mio !== pedidoInicio) return;
    const ajenas = leerAjenas(yo);
    const cola: bigint[] = [];
    for (let i = total; i >= 1n; i--) if (!ajenas.has(String(i))) cola.push(i);
    const n = cola.length;
    const mias: Tarjeta[] = [];
    let hechos = 0;
    let fallidas = 0;
    if (!n) pintarLista(mias);
    const trabajar = async () => {
      for (let id = cola.shift(); id !== undefined && mio === pedidoInicio; id = cola.shift()) {
        try {
          const g = await leer<Garantia>("obtener", { id });
          const rol = rolDe(g, yo);
          if (rol === "observador") ajenas.add(String(id));
          else {
            const extra = await extraDe(id, g);
            if (mio !== pedidoInicio) return;
            mias.push({ id, g, rol, extra });
            pintarLista(mias);
          }
        } catch {
          fallidas++;
        }
        hechos++;
        if (mio === pedidoInicio && hechos < n) estado(st, `Buscando tus garantías… ${hechos} de ${n}`);
      }
    };
    await Promise.all([trabajar(), trabajar(), trabajar(), trabajar()]);
    if (mio !== pedidoInicio) return;
    guardarAjenas(yo, ajenas);
    if (fallidas) estado(st, `No se pudieron leer ${fallidas} garantías. Vuelve a cargar para reintentar.`, "error");
    else if (!mias.length) estado(st, "Todavía no tienes garantías. Crea la primera con «Nueva garantía».");
    else estado(st, "");
  } catch (e) {
    if (mio !== pedidoInicio) return;
    estado(st, mensajeDeError(e), "error");
  }
}

$<HTMLFormElement>("#form-buscar").addEventListener("submit", (ev) => {
  ev.preventDefault();
  const valor = String(new FormData(ev.target as HTMLFormElement).get("id") ?? "").trim();
  if (!/^\d+$/.test(valor)) {
    estado($("#lista-estado"), "Escribe solo el número de la garantía (por ejemplo, 1).", "error");
    return;
  }
  location.hash = `g=${valor}`;
});

/**
 * Si un pago no se pudo enviar a la cuenta conectada (por ejemplo, porque no
 * tenía habilitados los soles), el contrato lo guarda a su nombre. Aquí se
 * muestra y se ofrece retirarlo.
 */
let pedidoRetirable = 0;
async function revisarRetirable(): Promise<void> {
  const caja = $("#retirable");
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
    <div class="tarjeta destacada">
      <p><strong>Tienes ${soles(monto)} por cobrar de una garantía cerrada.</strong></p>
      <p class="muted">No se pudo enviar a tu cuenta, quizás porque no tenía habilitados los soles de prueba. Retíralo cuando quieras.</p>
      <button type="button" class="grande">Retirar ${soles(monto)}</button>
      <p class="status" aria-live="polite"></p>
    </div>`;
  const b = $<HTMLButtonElement>("button", caja);
  const st = $<HTMLElement>(".status", caja);
  b.addEventListener("click", () =>
    accion(
      st,
      "Retirando",
      async () => {
        const cobrado = await escribir<bigint>("retirar", { cuenta: a, destino: a });
        void mostrarSaldo(a);
        void revisarRetirable();
        return `Listo, retiraste ${soles(cobrado)}.`;
      },
      [b],
    ),
  );
}

// ---------- 3 · Nueva garantía ----------

const formCrear = $<HTMLFormElement>("#form-crear");
$<HTMLInputElement>("input[name=fin]", formCrear).valueAsDate = new Date(Date.now() + 365 * 86_400_000);
const actaEntrada = bloqueActa(
  "Fotos del acta de entrada (una o más por ambiente)",
  "acta-entrada.json",
  "Checklist del acta de entrada, por ambiente",
);
$("#acta-entrada").replaceChildren(...actaEntrada.elementos);

// El árbitro de la demostración viene cargado: se toma de la garantía N.º 1.
const campoInquilino = $<HTMLInputElement>("input[name=inquilino]", formCrear);

/** En modo demo, el inquilino ya viene cargado con la cuenta de prueba. */
function prellenarDemo(): void {
  const ayuda = $("#ayuda-inquilino");
  if (!modoDemo()) {
    ayuda.hidden = true;
    return;
  }
  ayuda.hidden = false;
  if (rolDemoActivo() === "propietario") {
    const inq = direccionDemo("inquilino");
    if (inq && !campoInquilino.value.trim()) campoInquilino.value = inq;
    ayuda.textContent = "Modo demo: ya pusimos la cuenta del Inquilino de prueba.";
  } else {
    ayuda.textContent = "Estás viendo como Inquilino. Cambia a Propietario (arriba) para crear la garantía.";
  }
}
const campoArbitro = $<HTMLInputElement>("input[name=arbitro]", formCrear);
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

/** Aviso grande del plazo que tiene el inquilino para responder un reclamo. */
function avisoReclamo(g: Garantia, soyInquilino: boolean, ahora: bigint): string {
  const vence = g.reclamo_en + g.terminos.plazos.respuesta;
  if (ahora > vence) {
    return `<div class="alerta"><strong>Venció el plazo para responder el reclamo.</strong><span>Ya se puede cobrar lo reclamado.</span></div>`;
  }
  const quien = soyInquilino ? "Tienes" : "El inquilino tiene";
  return `
    <div class="alerta">
      <strong>${quien} un plazo para responder el reclamo de ${soles(g.reclamado)}.</strong>
      <span class="alerta-reloj" data-hasta="${vence}" data-texto="Tiempo restante"></span>
      <span>${soyInquilino ? "Si no estás de acuerdo, toca «Disputar el reclamo» y decide el árbitro. " : ""}Si nadie responde a tiempo, lo reclamado se le paga al propietario.</span>
    </div>`;
}

/** Link de WhatsApp para avisarle al inquilino que hay un reclamo. */
function whatsappReclamo(id: bigint, g: Garantia): HTMLAnchorElement {
  const cuando = new Date(Number(g.reclamo_en + g.terminos.plazos.respuesta) * 1000).toLocaleString("es-PE", {
    dateStyle: "long",
    timeStyle: "short",
  });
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

function mostrarCompartir(caja: HTMLElement, id: bigint | undefined): void {
  if (id === undefined) {
    caja.innerHTML = "";
    return;
  }
  const link = linkDe(id);
  const mensaje = `Hola, te envié una garantía de alquiler en Fidedigno. Revísala y deposita aquí: ${link}`;
  caja.innerHTML = `
    <div class="compartir">
      <p><strong>Envíale este link al inquilino.</strong> Lo abre, conecta su billetera, revisa los términos y deposita.</p>
      <div class="row">
        <input readonly value="${esc(link)}" aria-label="Link de la garantía" />
        <button type="button" class="secondary" data-copiar>Copiar link</button>
        <a class="boton secundario" href="https://wa.me/?text=${encodeURIComponent(mensaje)}" target="_blank" rel="noopener">Enviar por WhatsApp</a>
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

function reiniciarFormulario(): void {
  formCrear.hidden = false;
  $("#exito").hidden = true;
  estado($("#crear-estado"), "");
}

formCrear.addEventListener("submit", (ev) => {
  ev.preventDefault();
  const f = new FormData(formCrear);
  const el = $("#crear-estado");
  const enviar = $<HTMLButtonElement>("button[type=submit]", formCrear);
  void accion(
    el,
    "Creando la garantía",
    async () => {
      const dueno = cuenta();
      if (!dueno) throw new Error("Conecta una billetera primero.");
      if (!CONFIG.penSac) throw new Error("La app no está bien configurada.");
      const renta = aUnidades(String(f.get("renta")));
      const meses = BigInt(String(f.get("meses")));
      if (renta * meses < MIN_MONTO) {
        throw new Error(`La garantía debe ser de al menos ${soles(MIN_MONTO)}. Con esa renta da ${soles(renta * meses)}.`);
      }
      const plazos = PLAZOS[String(f.get("plazos") ?? "demo") as keyof typeof PLAZOS];
      if (!plazos) throw new Error("Elige los plazos.");
      const piso = await minPlazo().catch(() => MIN_PLAZO);
      if ([plazos.reclamo, plazos.respuesta, plazos.arbitro].some((p) => p < piso)) {
        throw new Error(`Este despliegue exige plazos de al menos ${duracion(piso)}. Elige plazos más largos.`);
      }
      const arbitro = String(f.get("arbitro") ?? "").trim();
      if (!arbitro) {
        const avanzado = campoArbitro.closest("details");
        if (avanzado) avanzado.open = true;
        campoArbitro.focus();
        throw new Error("Falta la cuenta del árbitro. Escríbela en «Avanzado».");
      }
      const contrato = [...($<HTMLInputElement>("input[name=contrato]", formCrear).files ?? [])];
      const { archivos: acta, json: actaJson } = await actaEntrada.recoger();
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
          acta_entrada: Buffer.from(
            await huella(acta, `Sin acta de entrada adjunta. Renta ${renta}, ${meses} rentas, fin ${fin_contrato}.`),
          ),
        },
      });
      // El checklist se baja para que el inquilino pueda comprobar que es la misma acta.
      if (actaJson) descargar(actaJson);
      formCrear.hidden = true;
      $("#exito").hidden = false;
      const botonDemo = $<HTMLButtonElement>("#exito-demo");
      botonDemo.hidden = !modoDemo();
      botonDemo.onclick = () => {
        location.hash = `g=${id}`;
        cambiarRolDemo("inquilino");
      };
      $("#exito-titulo").textContent = modoDemo()
        ? `Garantía N.º ${id} creada. Ahora ponte en el lugar del inquilino para depositar.`
        : `Garantía N.º ${id} creada. Ahora envíale el link al inquilino.`;
      $<HTMLAnchorElement>("#exito-ver").href = `#g=${id}`;
      mostrarCompartir($("#compartir-nueva"), modoDemo() ? undefined : id);
      $("#exito").scrollIntoView({ block: "nearest" });
      return "";
    },
    [enviar],
  );
});

// ---------- 4 · Detalle ----------

let idActual: bigint | undefined;
let pedido = 0; // para descartar respuestas viejas si se buscan números seguidos

async function cargarDetalle(id: bigint): Promise<void> {
  idActual = id;
  const mio = ++pedido;
  const el = $("#ver-estado");
  try {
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
    pintarDetalle(id, g, { acuerdo, salida, prorroga, histInq, histDueno });
    estado(el, "");
  } catch (e) {
    if (mio !== pedido) return;
    $("#detalle").innerHTML = "";
    mostrarCompartir($("#compartir"), undefined);
    estado(el, mensajeDeError(e), "error");
  }
}

function textoHistorial(h: Historial | undefined, rol: "inquilino" | "propietario"): string {
  if (!h) return "sin datos";
  if (rol === "inquilino") {
    if (h.como_inquilino === 0) return "todavía sin garantías cerradas como inquilino";
    return `${h.como_inquilino} garantía(s) cerrada(s) como inquilino, ${h.devueltas_completas} devuelta(s) completa(s), ${h.disputas} con disputa`;
  }
  if (h.como_dueno === 0) return "todavía sin garantías cerradas como propietario";
  return `${h.como_dueno} garantía(s) cerrada(s) como propietario, reclamó en ${h.con_reclamo}, ${h.disputas} con disputa`;
}

/** Cuándo vence una propuesta de salida o de prórroga (como en el contrato). */
function venceTexto(en: bigint | undefined, t: Terminos): string {
  if (en === undefined) return "";
  const vigencia = t.plazos.respuesta > 86_400n ? t.plazos.respuesta : 86_400n;
  return ` Si nadie la acepta, vence el ${fechaHora(en + vigencia)}.`;
}

/** La bóveda del detalle se conserva entre pantallas para poder animar los cambios de estado. */
let bvDetalle: Boveda | undefined;
let bvId: bigint | undefined;
let bvFase: Fase | undefined;

const DE_TEXTO: Record<DeQuien, string> = {
  propietario: "Propietario",
  inquilino: "Inquilino",
  árbitro: "Árbitro",
  cualquiera: "cualquiera de las partes",
};

function fraseDe(g: Garantia, fase: Fase): string {
  if (fase === "devuelta") return "La garantía volvió completa al inquilino.";
  if (fase === "dividida") {
    return `La garantía se repartió: ${soles(g.pagado_dueno)} para el propietario y ${soles(g.devuelto_inquilino)} para el inquilino.`;
  }
  return ESTADOS[g.estado.tag];
}

function pintarDetalle(id: bigint, g: Garantia, x: Extra): void {
  const yo = cuenta();
  const t = g.terminos;
  const rol = rolDe(g, yo);
  const tag = g.estado.tag;
  const ahora = ahoraSeg();
  const vista = vistaBoveda(g);
  const turno = turnoDe(g, x, ahora);
  // El link para el inquilino se muestra al propietario mientras falta el depósito.
  mostrarCompartir($("#compartir"), tag === "Creada" && rol === "propietario" && !modoDemo() ? id : undefined);

  const rubros = g.rubros
    .map((r: Rubro) => `<li>${CONCEPTOS[r.concepto.tag]} · ${soles(r.monto)} <code title="huella de la prueba">${hex(r.prueba).slice(0, 12)}…</code></li>`)
    .join("");

  const tercero = tag === "EnSalida" ? "Salida" : tag === "Reclamada" ? "Reclamo" : tag === "EnDisputa" ? "Disputa" : "Salida o reclamo";
  const pasos = ["Creada", "Activa", tercero, "Cerrada"];
  const actual = paso(tag);
  const linea = pasos
    .map((p, i) => {
      const hecho = i < actual || (tag === "Cerrada" && i === actual);
      const clase = hecho ? "hecho" : i === actual ? "actual" : "";
      return `<li class="${clase}"${i === actual ? ' aria-current="step"' : ""}><span class="n" aria-hidden="true">${hecho ? "✓" : i + 1}</span>${p}</li>`;
    })
    .join("");

  const corto = [t.plazos.reclamo, t.plazos.respuesta, t.plazos.arbitro].some((p) => p < 48n * 3600n);

  // Banner: de quién es el turno y cuánto falta.
  let banner: string;
  if (turno.de) {
    const mio = turno.de === rol;
    const vence = turno.plazo ? turno.plazo.desde + turno.plazo.dur : undefined;
    // Un plazo ya vencido no lleva reloj: la pantalla pasa a "Devolver garantía".
    const reloj =
      turno.plazo && vence !== undefined && turno.de !== "cualquiera"
        ? `<span class="turno-reloj" data-vence="${vence}" data-dur="${turno.plazo.dur}" role="timer"></span>`
        : turno.plazo
          ? `<span class="turno-reloj fin">el plazo ya venció</span>`
          : "";
    const cambiar =
      modoDemo() && (turno.de === "propietario" || turno.de === "inquilino") && turno.de !== rolDemoActivo()
        ? `<button type="button" class="turno-cambiar" data-rol="${turno.de}">Ver como ${etiquetaRol(turno.de)}</button>`
        : "";
    banner = `
      <div class="turno${mio ? " es-mio" : ""}" data-de="${turno.de}">
        <div class="turno-txt">
          <p class="turno-de">Turno de: ${esc(DE_TEXTO[turno.de])}${mio ? ` <span class="turno-tu">tú</span>` : ""}${reloj ? ` · ${reloj}` : ""}</p>
          <p class="turno-que">${esc(turno.queHacer)}</p>
        </div>
        ${cambiar}
      </div>`;
  } else {
    banner = `<div class="turno quieto"><div class="turno-txt"><p class="turno-que">${esc(turno.queHacer)}</p></div></div>`;
  }

  $("#detalle").innerHTML = `
    <article class="escena-tarjeta" data-fase="${vista.fase}">
      <header class="escena-top">
        <h3>Garantía N.º ${id}</h3>
        <span class="pill">${ESTADO_PILL[tag]}</span>
        ${yo ? `<span class="pill gris">${ROL_TEXTO[rol]}</span>` : ""}
      </header>
      ${banner}
      ${tag === "Reclamada" ? avisoReclamo(g, rol === "inquilino", ahora) : ""}
      <div id="bv-slot"></div>
      <p class="escena-frase">${esc(fraseDe(g, vista.fase))}</p>
      <ol class="linea" aria-label="Avance de la garantía">${linea}</ol>
    </article>
    <article class="card accion-card">
      ${tag === "Cancelada" ? `<p class="aviso">Esta garantía se canceló antes del depósito.</p>` : ""}
      ${tag === "Creada" && rol === "inquilino" && corto ? `<p class="aviso">Ojo, hay plazos de menos de 48 horas. Eso solo tiene sentido en una demostración. En producción el contrato exigiría al menos ${duracion(MIN_PLAZO_PRODUCCION)}.</p>` : ""}
      ${rubros ? `<p><strong>Reclamo por ${soles(g.reclamado)}</strong></p><ul>${rubros}</ul>` : ""}
      ${x.salida ? `<p class="aviso">Salida anticipada propuesta por ${x.salida.propone === g.dueno ? "el propietario" : "el inquilino"}. Falta que la otra parte la confirme, y hasta entonces no corre ningún plazo.${venceTexto(x.salida.en, t)}</p>` : ""}
      ${x.prorroga ? `<p class="aviso">Prórroga propuesta por ${x.prorroga.propone === g.dueno ? "el propietario" : "el inquilino"} hasta el ${fecha(x.prorroga.nuevo_fin)}. Falta que la otra parte la apruebe.${venceTexto(x.prorroga.en, t)}</p>` : ""}
      ${x.acuerdo ? `<p class="aviso">Acuerdo propuesto por ${x.acuerdo.propone === g.dueno ? "el propietario" : "el inquilino"}, con ${soles(x.acuerdo.al_dueno)} para el propietario y el resto para el inquilino.</p>` : ""}
      <div id="acciones"></div>
    </article>
    <details class="huellas">
      <summary>Detalles del contrato</summary>
      <dl>
        <dt>Monto</dt><dd>${soles(t.monto)} (${rentas(t.monto, t.renta)} de ${soles(t.renta)})</dd>
        <dt>Guardado hoy</dt><dd>${soles(g.saldo)}</dd>
        <dt>Fin del contrato</dt><dd>${fecha(t.fin_contrato)}</dd>
        <dt>Propietario</dt><dd><code>${corta(g.dueno)}</code></dd>
        <dt>Inquilino</dt><dd><code>${corta(t.inquilino)}</code></dd>
        <dt>Árbitro</dt><dd><code>${corta(t.arbitro)}</code></dd>
        <dt>Plazos</dt><dd>${duracion(t.plazos.reclamo)} para reclamar, ${duracion(t.plazos.respuesta)} para responder, ${duracion(t.plazos.arbitro)} para el árbitro</dd>
        <dt>Pagado al propietario</dt><dd>${soles(g.pagado_dueno)}</dd>
        <dt>Devuelto al inquilino</dt><dd>${soles(g.devuelto_inquilino)}</dd>
        <dt>Huella del contrato</dt><dd><code>${hex(t.hash_contrato).slice(0, 16)}…</code></dd>
        <dt>Huella del acta de entrada</dt><dd><code>${hex(t.acta_entrada).slice(0, 16)}…</code></dd>
        ${g.acta_salida ? `<dt>Huella del acta de salida</dt><dd><code>${hex(g.acta_salida).slice(0, 16)}…</code></dd>` : ""}
        ${tag === "Cerrada" && g.hash_cierre ? `<dt>Huella del laudo o acuerdo</dt><dd><code title="${hex(g.hash_cierre)}">${hex(g.hash_cierre).slice(0, 16)}…</code></dd>` : ""}
      </dl>
      <div class="historial">
        <p><strong>Historial verificable</strong> <span class="muted">(lo lleva el contrato, sin datos personales)</span></p>
        <ul>
          <li>Inquilino · ${textoHistorial(x.histInq, "inquilino")}</li>
          <li>Propietario · ${textoHistorial(x.histDueno, "propietario")}</li>
        </ul>
      </div>
    </details>`;

  // La bóveda: se vuelve a poner en la pantalla nueva y anima solo si cambió de fase mientras la mirabas.
  bvDetalle ??= crearBoveda();
  $("#bv-slot").append(bvDetalle.el);
  const animar = bvId === id && bvFase !== undefined && bvFase !== vista.fase;
  const total = g.pagado_dueno + g.devuelto_inquilino;
  bvDetalle.anillo(undefined);
  bvDetalle.poner(
    {
      ...vista,
      monto: soles(vista.abierta ? (total > 0n ? total : t.monto) : t.monto),
      total: total > 0n ? total : t.monto,
      yo: rol === "propietario" || rol === "inquilino" ? rol : undefined,
    },
    animar,
  );
  bvId = id;
  bvFase = vista.fase;

  $("#detalle")
    .querySelectorAll<HTMLButtonElement>(".turno-cambiar")
    .forEach((b) => b.addEventListener("click", () => cambiarRolDemo(b.dataset.rol as RolDemo)));

  montarAcciones(id, g, x, rol, ahora);
  ticTac();
}

// ---------- Acciones del detalle ----------

interface Construida {
  campos: HTMLElement[];
  ejecutar: () => Promise<void>;
}

function campoArchivo(texto: string, multiple = true): { label: HTMLLabelElement; input: HTMLInputElement } {
  const label = document.createElement("label");
  label.className = "file";
  label.textContent = texto;
  const input = document.createElement("input");
  input.setAttribute("aria-label", texto);
  input.type = "file";
  input.multiple = multiple;
  label.append(input);
  return { label, input };
}

function campoMonto(maximo: bigint, rotulo = "Monto al propietario en soles"): HTMLInputElement {
  const monto = document.createElement("input");
  monto.placeholder = `Monto al propietario (S/, máximo ${soles(maximo)})`;
  monto.inputMode = "decimal";
  monto.setAttribute("aria-label", rotulo);
  return monto;
}

const hashDe = async (i: HTMLInputElement) => Buffer.from(await hashArchivos(i.files ?? []));

/** Campos y firma de cada acción posible. La decisión de cuál mostrar la toma flujo.ts. */
function construir(a: AccionId, id: bigint, g: Garantia, x: Extra): Construida {
  const t = g.terminos;
  const yo = cuenta();
  const vacia: Construida = { campos: [], ejecutar: async () => {} };
  const simple = (metodo: string, args: Record<string, unknown> = { id }): Construida => ({
    campos: [],
    ejecutar: async () => {
      await escribir(metodo, args);
    },
  });

  switch (a) {
    case "depositar":
      // Se firman los términos completos, tal cual están en la cadena.
      return simple("depositar", { id, terminos: t });
    case "cancelar":
      return simple("cancelar");
    case "confirmar_salida": {
      const sal = x.salida;
      if (!sal) return vacia;
      return simple("confirmar_salida", { id, por: yo, acta: sal.acta });
    }
    case "proponer_salida":
    case "registrar_salida": {
      const acta = bloqueActa("Fotos del acta de salida (opcional)", "acta-salida.json", "Estado al devolver el inmueble");
      const nota = document.createElement("p");
      nota.className = "muted";
      nota.textContent =
        a === "proponer_salida"
          ? `Antes del fin del contrato (${fecha(t.fin_contrato)}) la salida necesita las dos firmas. Así nadie puede terminar el alquiler a espaldas del otro.`
          : "Registra la devolución del inmueble. Desde ahí corre el plazo de reclamo.";
      return {
        campos: [nota, ...acta.elementos],
        ejecutar: async () => {
          const { archivos, json } = await acta.recoger();
          const hash = Buffer.from(await huella(archivos, `Sin acta de salida adjunta. Garantía N.º ${id}.`));
          await escribir("registrar_salida", { id, por: yo, acta_salida: hash });
          if (json) descargar(json);
        },
      };
    }
    case "aceptar_prorroga": {
      const pror = x.prorroga;
      if (!pror) return vacia;
      return simple("aceptar_prorroga", { id, por: yo, nuevo_fin: pror.nuevo_fin });
    }
    case "proponer_prorroga": {
      const l = document.createElement("label");
      l.textContent = "Nuevo fin del contrato";
      const nuevoFin = document.createElement("input");
      nuevoFin.type = "date";
      l.append(nuevoFin);
      return {
        campos: [l],
        ejecutar: async () => {
          if (!nuevoFin.value) throw new Error("Elige la nueva fecha de fin.");
          await escribir("proponer_prorroga", { id, por: yo, nuevo_fin: finDelDia(nuevoFin.value) });
        },
      };
    }
    case "dar_conformidad":
      return simple("dar_conformidad");
    case "reclamar": {
      const r = camposReclamo();
      return {
        campos: [r.elemento],
        ejecutar: async () => {
          const rubros = await r.leer();
          const total = rubros.reduce((s, y) => s + y.monto, 0n);
          if (total > g.saldo) throw new Error(`El reclamo (${soles(total)}) supera la garantía (${soles(g.saldo)}).`);
          await escribir("reclamar", { id, rubros });
        },
      };
    }
    case "devolver_sin_reclamo":
      return simple("devolver_sin_reclamo");
    case "aceptar_reclamo":
      return simple("aceptar_reclamo");
    case "disputar":
      return simple("disputar");
    case "ejecutar_reclamo_firme":
      return simple("ejecutar_reclamo_firme");
    case "laudar": {
      const monto = campoMonto(g.reclamado);
      const laudo = campoArchivo("Laudo firmado (PDF)", false);
      return {
        campos: [monto, laudo.label],
        ejecutar: async () => {
          await escribir("laudar", { id, al_dueno: aUnidades(monto.value), hash_laudo: await hashDe(laudo.input) });
        },
      };
    }
    case "liquidar_sin_laudo":
      return simple("liquidar_sin_laudo");
    case "aceptar_acuerdo": {
      const ac = x.acuerdo;
      if (!ac) return vacia;
      return simple("aceptar_acuerdo", { id, por: yo, al_dueno: ac.al_dueno, hash: ac.hash });
    }
    case "proponer_acuerdo": {
      const nota = document.createElement("p");
      nota.className = "muted";
      nota.textContent = "Por ejemplo, lo firmado en la conciliación gratuita del MINJUS.";
      const monto = campoMonto(g.saldo);
      const doc = campoArchivo("Acta de conciliación o documento del acuerdo", false);
      return {
        campos: [nota, monto, doc.label],
        ejecutar: async () => {
          await escribir("proponer_acuerdo", { id, por: yo, al_dueno: aUnidades(monto.value), hash: await hashDe(doc.input) });
        },
      };
    }
    case "extender":
      return simple("extender");
    case "ninguna":
      return vacia;
  }
}

function montarAcciones(id: bigint, g: Garantia, x: Extra, rol: Rol, ahora: bigint): void {
  const cont = $("#acciones");
  const st = () => $("#accion-estado");
  const ocupar = () => [...cont.querySelectorAll<HTMLElement>("button")];
  const tag = g.estado.tag;
  estado(st(), "");

  const correr = (etiqueta: string, ejecutar: () => Promise<void>, activo?: HTMLElement) =>
    accion(
      st(),
      etiqueta,
      async () => {
        await ejecutar();
        await cargarDetalle(id);
      },
      ocupar(),
      activo,
    );
  const boton = (etiqueta: string, ejecutar: () => Promise<void>, clase: string): HTMLButtonElement => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = etiqueta;
    b.className = clase;
    b.addEventListener("click", () => void correr(etiqueta, ejecutar, b));
    return b;
  };

  if (!cuenta()) {
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = "Estás viendo esta garantía sin billetera. Conéctala para firmar.";
    const b = document.createElement("button");
    b.type = "button";
    b.className = "grande";
    b.textContent = "Conectar billetera";
    b.addEventListener("click", conectarBilletera);
    cont.append(p, b);
    return;
  }

  const sig = siguienteAccion(g, rol, ahora, x);
  const todas = accionesDisponibles(g, rol, ahora, x);

  // Si es el inquilino y falta depositar, puede comprobar el acta antes de firmar.
  if (tag === "Creada" && rol === "inquilino") cont.append(comprobarActa(g.terminos));

  const principal = todas.find((a) => a.accion === sig.accion);
  if (principal) {
    const c = construir(principal.accion, id, g, x);
    cont.append(...c.campos, boton(principal.etiqueta, c.ejecutar, "grande"));
  } else if (sig.esperando) {
    const p = document.createElement("p");
    p.className = "esperando";
    p.textContent = sig.esperando.texto;
    cont.append(p);
  } else if (tag !== "Cerrada" && tag !== "Cancelada") {
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent =
      rol === "observador" ? "Tu cuenta no es parte de esta garantía." : "No tienes firmas pendientes en esta garantía.";
    cont.append(p);
  }

  // Con un reclamo en curso, el propietario puede avisarle al inquilino por WhatsApp.
  if (tag === "Reclamada" && rol === "propietario" && !modoDemo() && ahora <= g.reclamo_en + g.terminos.plazos.respuesta) {
    cont.append(whatsappReclamo(id, g));
  }

  const resto = todas.filter((a) => a.accion !== sig.accion);
  if (!resto.length) return;
  const mas = document.createElement("details");
  mas.className = "mas-opciones";
  mas.innerHTML = `<summary>Más opciones</summary>`;
  // Si el propietario puede reclamar, el formulario queda a la vista.
  const abrirReclamo = !principal || principal.accion === "dar_conformidad";
  for (const a of resto) {
    const c = construir(a.accion, id, g, x);
    if (!c.campos.length) {
      mas.append(boton(a.etiqueta, c.ejecutar, "secondary"));
      continue;
    }
    const d = document.createElement("details");
    d.className = "opcion";
    const s = document.createElement("summary");
    s.textContent = a.etiqueta;
    d.append(s, ...c.campos, boton(a.etiqueta, c.ejecutar, ""));
    if (a.accion === "reclamar" && abrirReclamo && tag === "EnSalida") {
      d.open = true;
      mas.open = true;
    }
    mas.append(d);
  }
  cont.append(mas);
}

/** Comprobar el acta de entrada es opcional: la huella ya queda en los términos que firma. */
function comprobarActa(t: Terminos): HTMLElement {
  const det = document.createElement("details");
  det.innerHTML = `<summary>Comprobar el acta de entrada (opcional)</summary>`;
  const acta = campoArchivo("Las fotos del acta y el archivo acta-entrada.json que te envió el propietario");
  const res = document.createElement("p");
  res.className = "status";
  res.setAttribute("aria-live", "polite");
  det.append(acta.label, res);
  acta.input.addEventListener("change", async () => {
    if (!acta.input.files?.length) return;
    const ok = hex(await hashArchivos(acta.input.files)) === hex(t.acta_entrada);
    estado(
      res,
      ok ? "Coincide con el acta que firmó el propietario." : "No coincide. Pídele al propietario las mismas fotos y el mismo archivo.",
      ok ? "ok" : "error",
    );
  });
  return det;
}

/** Formulario de reclamo por rubros (renta, servicios, daños, limpieza), cada uno con su prueba. */
function camposReclamo(): { elemento: HTMLElement; leer: () => Promise<{ concepto: { tag: ConceptoTag; values: undefined }; monto: bigint; prueba: Buffer }[]> } {
  const div = document.createElement("div");
  div.className = "reclamo";
  div.innerHTML = `
    <p class="muted">Solo por renta impaga, servicios, daños o limpieza, con prueba. Lo que no reclames regresa al inquilino de inmediato.</p>
    <p class="aviso"><strong>El desgaste normal por uso no se cobra.</strong> Daños y limpieza se comparan con el acta de entrada, y la prueba (fotos, boletas, presupuestos) no puede contradecirla.</p>
    <div class="rubros"></div>
    <button type="button" class="secondary" data-mas>+ Agregar otro concepto</button>`;
  const lista = $(".rubros", div);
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
  $("[data-mas]", div).addEventListener("click", agregar);
  return {
    elemento: div,
    leer: async () => {
      const rubros = [];
      for (const fila of lista.querySelectorAll<HTMLElement>(".rubro")) {
        const sel = $<HTMLSelectElement>("select", fila).value as ConceptoTag;
        const monto = aUnidades($<HTMLInputElement>("input[inputmode]", fila).value);
        let files: File[] = [...($<HTMLInputElement>("input[type=file]", fila).files ?? [])];
        // Demo mode: let the jury try a claim without having a file at hand.
        if (files.length === 0 && modoDemo()) {
          files = [new File([`Prueba de ejemplo (modo demo): ${sel}, ${soles(monto)}`], "prueba-demo.txt")];
        }
        rubros.push({
          concepto: { tag: sel, values: undefined },
          monto,
          prueba: Buffer.from(await hashArchivos(files)),
        });
      }
      return rubros;
    },
  };
}

// ---------- Cuenta regresiva ----------

/** Cada segundo actualiza los relojes de la pantalla. Cuando uno vence, recarga la pantalla una vez. */
function ticTac(): void {
  for (const el of document.querySelectorAll<HTMLElement>("[data-vence]")) {
    const vence = Number(BigInt(el.dataset.vence ?? "0")) * 1000;
    const dur = Number(BigInt(el.dataset.dur ?? "1")) * 1000;
    const falta = vence - Date.now();
    el.textContent = falta > 0 ? `quedan ${cuentaCorta(falta / 1000)}` : "venció";
    bvDetalle?.anillo(falta > 0 ? falta / dur : 0);
    // Un segundo y medio de margen: el contrato cuenta en segundos enteros.
    if (falta <= -1500 && !el.dataset.vencido) {
      el.dataset.vencido = "1";
      ruta(true);
    }
  }
  for (const el of document.querySelectorAll<HTMLElement>("[data-hasta]")) {
    const falta = Number(BigInt(el.dataset.hasta ?? "0")) * 1000 - Date.now();
    el.textContent = `${el.dataset.texto ?? ""} · ${cuentaRegresiva(falta)}${falta > 0 ? ` (vence ${new Date(Date.now() + falta).toLocaleString("es-PE")})` : ""}`;
    // Un segundo de margen: el contrato cuenta en segundos enteros.
    if (falta <= -1500 && !el.dataset.vencido) {
      el.dataset.vencido = "1";
      ruta(true);
    }
  }
}
window.setInterval(ticTac, 1000);

// ---------- Portada: bóveda viva ----------

const heroEl = $("#hero");
const heroBv = crearBoveda();
$("#hero-bv").append(heroBv.el);
let detenerHistoria: (() => void) | undefined;

/** Arranca o frena la historia de la portada según se vea o no. Sin animación si la persona la desactivó. */
function sincronizarHistoria(): void {
  detenerHistoria?.();
  detenerHistoria = undefined;
  if (heroEl.hidden || document.hidden) return;
  if (reducido()) {
    heroBv.poner(
      { fase: "guardada", llenadoBp: 10_000, inquilinoBp: 0, duenoBp: 0, inquilinoMonto: 0n, duenoMonto: 0n, abierta: false, monto: "S/ 6,712.00", total: 6712n * 10_000_000n },
      false,
    );
    heroEl.dataset.paso = "2";
    return;
  }
  detenerHistoria = heroBv.historia((n) => {
    heroEl.dataset.paso = String(n);
  });
}

function mostrarHero(): void {
  $("#app").hidden = true;
  heroEl.hidden = false;
  pantallaActual = undefined;
  window.scrollTo({ top: 0 });
  sincronizarHistoria();
}

/** La bóveda se inclina hacia donde apunta el puntero. */
function inclinarCon(zona: HTMLElement, bv: () => Boveda | undefined): void {
  zona.addEventListener("pointermove", (ev) => {
    if (reducido()) return;
    const b = bv();
    if (!b) return;
    const r = b.el.getBoundingClientRect();
    const x = (ev.clientX - (r.left + r.width / 2)) / Math.max(r.width, 280);
    const y = (ev.clientY - (r.top + r.height / 2)) / Math.max(r.height, 280);
    b.inclinar(Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y)));
  });
  zona.addEventListener("pointerleave", () => bv()?.inclinar(0, 0));
}
inclinarCon(heroEl, () => heroBv);
inclinarCon($("#pantalla-detalle"), () => bvDetalle);
document.addEventListener("visibilitychange", sincronizarHistoria);
window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", sincronizarHistoria);
sincronizarHistoria();

// ---------- Ruta ----------

function ruta(forzar = false): void {
  const m = /^#g=(\d+)$/.exec(location.hash);
  if (m) {
    // Quien ya conectó pero todavía no está listo termina de preparar su cuenta antes de ver la garantía.
    if (cuenta() && !estaLista()) {
      mostrar("conectar");
      pintarConectar();
      return;
    }
    const venia = pantallaActual;
    mostrar("detalle");
    const id = BigInt(m[1]!);
    if (forzar || venia !== "detalle" || id !== idActual) void cargarDetalle(id);
    return;
  }
  if (!estaLista()) {
    mostrar("conectar");
    pintarConectar();
    return;
  }
  if (location.hash === "#nueva") {
    if (pantallaActual !== "nueva") reiniciarFormulario();
    mostrar("nueva");
    prellenarDemo();
    return;
  }
  const venia = pantallaActual;
  mostrar("inicio");
  if (forzar || venia !== "inicio") void cargarInicio();
}

window.addEventListener("hashchange", () => ruta());

$("#btn-empezar").addEventListener("click", conectarBilletera);

// El link #g=ID (lo que recibe el inquilino) entra directo a la garantía.
if (/^#g=\d+$/.test(location.hash)) ruta();

// Si la demo estaba en marcha en esta pestaña (o se abre un link de garantía y hay una demo guardada), se retoma.
{
  let enMarcha = false;
  try {
    enMarcha = sessionStorage.getItem(CLAVE_SESION_DEMO) === "1";
  } catch {
    // nada
  }
  if (hayDemoGuardada()) {
    if (enMarcha || /^#g=\d+$/.test(location.hash)) void empezarDemo();
    else $("#btn-demo").textContent = "Continuar la demo";
  }
}

iniciarBilleteras($("#billetera"));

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
