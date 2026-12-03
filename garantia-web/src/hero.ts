// Movimiento de la portada: la tarjeta de ejemplo que recorre los pasos,
// la aparición al hacer scroll, los números que cuentan y los botones
// que llevan a la app. No toca la cadena.

const sinMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Estado del botón "Pausar animación": frena el ciclo de la tarjeta y las animaciones CSS. */
let pausado = false;
let reanudarCiclo: (() => void) | undefined;
let timerCiclo: number | undefined;

/** La tarjeta de ejemplo: marca los pasos uno por uno y vuelve a empezar. */
function animarMock(): void {
  const pasos = [...document.querySelectorAll<HTMLLIElement>("#mock-pasos li")];
  const estado = document.querySelector<HTMLElement>("#mock-estado");
  const moneda = document.querySelector<HTMLElement>("#moneda");
  if (!pasos.length || !estado) return;

  const textos = ["Activa", "Activa", "En salida", "Cerrada"];
  const pintar = (n: number) => {
    pasos.forEach((li, i) => {
      li.classList.toggle("hecho", i < n);
      li.classList.toggle("actual", i === n);
    });
    estado.textContent = textos[Math.min(n, textos.length - 1)] ?? "";
    estado.classList.toggle("cerrada", n >= pasos.length);
    if (moneda && n >= pasos.length) {
      moneda.classList.remove("vuela");
      void moneda.offsetWidth; // reinicia la animación
      moneda.classList.add("vuela");
    }
  };

  if (sinMovimiento) {
    pintar(pasos.length);
    return;
  }
  // Pasos: 0..4 (4 = todo hecho). El paso de la ventana dura más.
  const duraciones = [1200, 1400, 2600, 3200, 2600];
  let n = 0;
  const siguiente = () => {
    if (pausado) return;
    pintar(n);
    const espera = duraciones[n] ?? 1500;
    n = n >= pasos.length ? 0 : n + 1;
    timerCiclo = window.setTimeout(siguiente, espera);
  };
  reanudarCiclo = siguiente;
  siguiente();
}

/** Botón para pausar la animación de la portada (accesibilidad). */
function pausar(): void {
  const boton = document.querySelector<HTMLButtonElement>("#btn-pausar");
  const visual = document.querySelector<HTMLElement>(".hero-visual");
  if (!boton || !visual) return;
  boton.addEventListener("click", () => {
    pausado = !pausado;
    boton.setAttribute("aria-pressed", String(pausado));
    visual.classList.toggle("pausado", pausado);
    if (pausado) window.clearTimeout(timerCiclo);
    else reanudarCiclo?.();
  });
}

/** Aparición suave de los bloques al entrar en pantalla. */
function revelar(): void {
  const els = document.querySelectorAll<HTMLElement>(".revelar");
  if (sinMovimiento || !("IntersectionObserver" in window)) {
    els.forEach((el) => el.classList.add("visible"));
    return;
  }
  const obs = new IntersectionObserver(
    (entradas) => {
      for (const e of entradas) {
        if (!e.isIntersecting) continue;
        e.target.classList.add("visible");
        obs.unobserve(e.target);
      }
    },
    { threshold: 0.15 },
  );
  els.forEach((el, i) => {
    el.style.setProperty("--retraso", `${(i % 4) * 90}ms`);
    obs.observe(el);
  });
}

/** Los números de la franja de datos cuentan desde 0. */
function contar(): void {
  const els = document.querySelectorAll<HTMLElement>("[data-contar]");
  const formato = (v: number, decimales: number) =>
    v.toLocaleString("es-AR", { minimumFractionDigits: decimales, maximumFractionDigits: decimales });
  const obs = new IntersectionObserver(
    (entradas) => {
      for (const e of entradas) {
        if (!e.isIntersecting) continue;
        obs.unobserve(e.target);
        const el = e.target as HTMLElement;
        const fin = Number(el.dataset.contar);
        const decimales = el.dataset.contar?.includes(".") ? 1 : 0;
        const pre = el.dataset.prefijo ?? "";
        const suf = el.dataset.sufijo ?? "";
        const t0 = performance.now();
        const paso = (t: number) => {
          const p = Math.min(1, (t - t0) / 1400);
          const suave = 1 - Math.pow(1 - p, 3);
          el.textContent = pre + formato(fin * suave, decimales) + suf;
          if (p < 1) requestAnimationFrame(paso);
        };
        requestAnimationFrame(paso);
        // Por si el navegador frena las animaciones: el valor final siempre queda.
        window.setTimeout(() => (el.textContent = pre + formato(fin, decimales) + suf), 1600);
      }
    },
    { threshold: 0.4 },
  );
  if (sinMovimiento) return;
  els.forEach((el) => obs.observe(el));
}

/** Los botones de la portada abren la pestaña que corresponde. */
function botones(): void {
  for (const a of document.querySelectorAll<HTMLAnchorElement>("[data-ir]")) {
    a.addEventListener("click", () => {
      document.querySelector<HTMLButtonElement>(`[data-tab="${a.dataset.ir}"]`)?.click();
      const id = a.dataset.id;
      const form = document.querySelector<HTMLFormElement>("#form-buscar");
      if (id && form) {
        (form.elements.namedItem("id") as HTMLInputElement).value = id;
        form.requestSubmit();
      }
    });
  }
}

animarMock();
pausar();
revelar();
contar();
botones();
