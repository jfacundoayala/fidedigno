// La bóveda: el dinero de la garantía, a la vista. Una caja fuerte con puerta de
// vidrio en CSS 3D, un anillo de cuenta regresiva y billetes que vuelan entre
// el inquilino, la bóveda y el propietario (Web Animations API, sin librerías).

import { UNIDAD, soles } from "./flujo.ts";
import type { Fase, VistaBoveda } from "./vista.ts";

export type Parte = "inquilino" | "propietario";

export interface EntradaBoveda extends VistaBoveda {
  /** Texto del monto: "S/ 6,712.00". */
  monto: string;
  /** Monto en unidades del contrato, para repartir al cerrar. */
  total: bigint;
  /** Quién mira la pantalla (se marca con "tú"). */
  yo?: Parte;
}

export interface Boveda {
  el: HTMLElement;
  poner(v: EntradaBoveda, animar: boolean): void;
  /** Fracción de tiempo que queda (0 a 1). undefined oculta el anillo. */
  anillo(fraccion: number | undefined): void;
  /** Inclina la bóveda: x e y entre -1 y 1. */
  inclinar(x: number, y: number): void;
  /** Reproduce en bucle la historia corta del hero. Devuelve la función que la detiene. */
  historia(onPaso: (paso: 0 | 1 | 2 | 3) => void): () => void;
}

const reducido = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const espera = (ms: number) => new Promise<void>((ok) => window.setTimeout(ok, ms));

const ETIQUETAS: Record<Fase, string> = {
  vacia: "Esperando el depósito",
  guardada: "Garantía guardada",
  "en-salida": "Garantía guardada",
  reclamo: "Garantía en revisión",
  disputa: "Garantía en revisión",
  devuelta: "Volvió al inquilino",
  dividida: "Repartida entre las partes",
  cancelada: "Garantía cancelada",
};

const PLANTILLA = `
  <div class="bv-escenario">
    <div class="bv-persp">
      <div class="bv-flota">
        <div class="bv-escena">
          <svg class="bv-anillo" viewBox="0 0 240 240" aria-hidden="true" focusable="false">
            <circle class="bv-pista" cx="120" cy="120" r="112" />
            <circle class="bv-prog" cx="120" cy="120" r="112" />
          </svg>
          <div class="bv-cuerpo">
            <div class="bv-interior">
              <p class="bv-etiqueta"></p>
              <p class="bv-monto" aria-hidden="true"></p>
              <div class="bv-fajos" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
            </div>
            <div class="bv-puerta" aria-hidden="true">
              <span class="bv-brillo"></span>
              <svg class="bv-rueda" viewBox="0 0 64 64" focusable="false">
                <circle cx="32" cy="32" r="29" class="r-aro" />
                <circle cx="32" cy="32" r="8" class="r-eje" />
                <path d="M32 6v18M32 40v18M6 32h18M40 32h18M14 14l12 12M38 38l12 12M50 14L38 26M26 38L14 50" class="r-radios" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="bv-sombra" aria-hidden="true"></div>
  </div>
  <div class="bv-partes">
    <p class="bv-parte" data-parte="inquilino"><span class="bv-quien">Inquilino</span><span class="bv-recibe"></span></p>
    <p class="bv-parte" data-parte="propietario"><span class="bv-quien">Propietario</span><span class="bv-recibe"></span></p>
  </div>
  <div class="bv-vuelo" aria-hidden="true"></div>`;

export function crearBoveda(): Boveda {
  const el = document.createElement("div");
  el.className = "bv";
  el.dataset.fase = "vacia";
  el.dataset.abierta = "0";
  el.dataset.fajos = "0";
  el.innerHTML = PLANTILLA;

  const q = <T extends Element>(sel: string, raiz: ParentNode = el) => raiz.querySelector(sel) as T;
  const persp = q<HTMLElement>(".bv-persp");
  const vuelo = q<HTMLElement>(".bv-vuelo");
  const cuerpo = q<HTMLElement>(".bv-cuerpo");
  const etiqueta = q<HTMLElement>(".bv-etiqueta");
  const montoEl = q<HTMLElement>(".bv-monto");
  const fajos = [...el.querySelectorAll<HTMLElement>(".bv-fajos i")];
  const parte = (p: Parte) => q<HTMLElement>(`.bv-parte[data-parte="${p}"]`);
  const recibe = (p: Parte) => q<HTMLElement>(".bv-recibe", parte(p));

  let fase: Fase = "vacia";
  let abierta = false;
  let montoActual = "";
  let semilla = 0; // cancela animaciones de conteo viejas
  const mios = new WeakMap<HTMLElement, number>();

  // ---- Vuelo de billetes y monedas ----
  function volar(desde: Element, hacia: Element, n: number, demora = 0): void {
    if (reducido() || n <= 0) return;
    const r = el.getBoundingClientRect();
    const a = desde.getBoundingClientRect();
    const b = hacia.getBoundingClientRect();
    const x0 = a.left + a.width / 2 - r.left;
    const y0 = a.top + a.height / 2 - r.top;
    const x1 = b.left + b.width / 2 - r.left;
    const y1 = b.top + b.height / 2 - r.top;
    for (let i = 0; i < n; i++) {
      const it = document.createElement("i");
      it.className = i % 3 === 2 ? "bv-moneda" : "bv-billete";
      vuelo.append(it);
      const jx = (Math.random() - 0.5) * 60;
      const arco = -40 - Math.random() * 50;
      const giro = (Math.random() - 0.5) * 360;
      const anim = it.animate(
        [
          { transform: `translate(${x0}px, ${y0}px) scale(0.4) rotate(0deg)`, opacity: 0 },
          {
            transform: `translate(${(x0 + x1) / 2 + jx}px, ${(y0 + y1) / 2 + arco}px) scale(1.15) rotate(${giro / 2}deg)`,
            opacity: 1,
            offset: 0.45,
          },
          { transform: `translate(${x1}px, ${y1}px) scale(0.6) rotate(${giro}deg)`, opacity: 0 },
        ],
        { duration: 1000, delay: demora + i * 90, easing: "cubic-bezier(0.3, 0.1, 0.3, 1)", fill: "both" },
      );
      anim.onfinish = () => it.remove();
    }
  }

  function cancelarConteos(): void {
    for (const p of ["inquilino", "propietario"] as const) mios.set(recibe(p), -1);
  }

  function contar(destino: HTMLElement, final: bigint, prefijo: string): void {
    const mio = ++semilla;
    mios.set(destino, mio);
    if (reducido() || final <= 0n) {
      destino.textContent = final > 0n ? `${prefijo}${soles(final)}` : "";
      return;
    }
    const t0 = performance.now();
    const paso = (t: number) => {
      if (mios.get(destino) !== mio) return;
      const k = Math.min(1, (t - t0) / 1100);
      const suave = 1 - Math.pow(1 - k, 3);
      const v = (final * BigInt(Math.round(suave * 1000))) / 1000n;
      destino.textContent = `${prefijo}${soles(v)}`;
      if (k < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }

  function fajosPara(v: VistaBoveda): number {
    if (v.abierta) return 0;
    return Math.min(4, Math.round(v.llenadoBp / 2500));
  }

  function pintarFajos(n: number, v: VistaBoveda): void {
    el.dataset.fajos = String(n);
    // Cuántos fajos son del propietario al repartir (para el color).
    const doradosFin = Math.round((v.duenoBp / 10_000) * 4);
    fajos.forEach((f, i) => {
      f.classList.toggle("on", i < n);
      f.classList.toggle("dorado", v.fase === "dividida" && i >= 4 - doradosFin);
    });
  }

  function aplicar(v: EntradaBoveda): void {
    el.dataset.fase = v.fase;
    etiqueta.textContent = ETIQUETAS[v.fase];
    montoActual = v.monto;
    montoEl.textContent = v.fase === "cancelada" ? "" : v.monto;
    pintarFajos(fajosPara(v), v);
    for (const p of ["inquilino", "propietario"] as const) {
      const e = parte(p);
      e.classList.toggle("es-yo", v.yo === p);
      q<HTMLElement>(".bv-quien", e).textContent = (p === "inquilino" ? "Inquilino" : "Propietario") + (v.yo === p ? " (tú)" : "");
    }
  }

  function poner(v: EntradaBoveda, animar: boolean): void {
    const antes = fase;
    const abiertaAntes = abierta;
    const flujo = animar && !reducido();
    aplicar(v);
    fase = v.fase;
    abierta = v.abierta;
    el.dataset.abierta = v.abierta ? "1" : "0";

    // Se depositó: entran los billetes.
    if (flujo && antes === "vacia" && v.fase !== "vacia" && !v.abierta) {
      el.dataset.fajos = "0";
      fajos.forEach((f) => f.classList.remove("on"));
      volar(parte("inquilino"), cuerpo, 8);
      window.setTimeout(() => pintarFajos(fajosPara(v), v), 650);
    }

    // Se cerró: gira la rueda, se abre y el dinero sale hacia quien le toca.
    const resultado = (monto: bigint, p: Parte, prefijo: string) => {
      const dest = recibe(p);
      parte(p).classList.toggle("recibio", monto > 0n);
      if (monto > 0n) contar(dest, monto, prefijo);
      else dest.textContent = "";
    };
    if (v.abierta && v.fase !== "cancelada") {
      if (flujo && !abiertaAntes) {
        for (const p of ["inquilino", "propietario"] as const) recibe(p).textContent = "";
        // La puerta tarda en abrirse (ver CSS): el dinero sale cuando ya se ve el interior.
        window.setTimeout(() => {
          volar(cuerpo, parte("inquilino"), Math.max(0, Math.round((v.inquilinoBp / 10_000) * 9)), 0);
          volar(cuerpo, parte("propietario"), Math.max(0, Math.round((v.duenoBp / 10_000) * 9)), 120);
          window.setTimeout(() => {
            resultado(v.inquilinoMonto, "inquilino", "+ ");
            resultado(v.duenoMonto, "propietario", "+ ");
          }, 700);
        }, 900);
      } else {
        cancelarConteos();
        for (const p of ["inquilino", "propietario"] as const) {
          const m = p === "inquilino" ? v.inquilinoMonto : v.duenoMonto;
          parte(p).classList.toggle("recibio", m > 0n);
          recibe(p).textContent = m > 0n ? `+ ${soles(m)}` : "";
        }
      }
    } else {
      cancelarConteos();
      for (const p of ["inquilino", "propietario"] as const) {
        recibe(p).textContent = "";
        parte(p).classList.remove("recibio");
      }
    }
  }

  // ---- Anillo ----
  const prog = q<SVGCircleElement>(".bv-prog");
  function anillo(fraccion: number | undefined): void {
    if (fraccion === undefined) {
      el.dataset.anillo = "0";
      return;
    }
    const f = Math.max(0, Math.min(1, fraccion));
    el.dataset.anillo = "1";
    el.dataset.urgente = f < 0.2 ? "1" : "0";
    prog.style.setProperty("--p", f.toFixed(4));
  }

  // ---- Inclinación ----
  function inclinar(x: number, y: number): void {
    persp.style.setProperty("--ry", `${(x * 14).toFixed(2)}deg`);
    persp.style.setProperty("--rx", `${(-y * 10).toFixed(2)}deg`);
  }

  // ---- Historia del hero ----
  function historia(onPaso: (paso: 0 | 1 | 2 | 3) => void): () => void {
    let vivo = true;
    const base = (
      f: Fase,
      llenadoBp: number,
      abierta: boolean,
      inquilinoBp = 0,
    ): EntradaBoveda => ({
      fase: f,
      llenadoBp,
      inquilinoBp,
      duenoBp: 0,
      inquilinoMonto: inquilinoBp > 0 ? 6712n * UNIDAD : 0n,
      duenoMonto: 0n,
      abierta,
      monto: "S/ 6,712.00",
      total: 6712n * UNIDAD,
    });
    const cuenta = async (ms: number) => {
      const t0 = performance.now();
      while (vivo) {
        const k = (performance.now() - t0) / ms;
        if (k >= 1) break;
        anillo(1 - k);
        await new Promise((ok) => requestAnimationFrame(ok));
      }
    };
    void (async () => {
      while (vivo) {
        poner(base("vacia", 0, false), false);
        anillo(undefined);
        onPaso(0);
        await espera(1100);
        if (!vivo) return;
        onPaso(1);
        poner(base("guardada", 10_000, false), true);
        await espera(2200);
        if (!vivo) return;
        onPaso(2);
        await cuenta(3400);
        if (!vivo) return;
        anillo(undefined);
        onPaso(3);
        poner(base("devuelta", 0, true, 10_000), true);
        await espera(5200);
        if (!vivo) return;
        poner(base("vacia", 0, false), false);
        await espera(900);
      }
    })();
    return () => {
      vivo = false;
    };
  }

  // Estado inicial coherente.
  aplicar({ fase: "vacia", llenadoBp: 0, inquilinoBp: 0, duenoBp: 0, inquilinoMonto: 0n, duenoMonto: 0n, abierta: false, monto: montoActual || "S/ 0.00", total: 0n });

  return { el, poner, anillo, inclinar, historia };
}
