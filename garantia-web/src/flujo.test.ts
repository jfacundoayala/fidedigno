import { test } from "node:test";
import assert from "node:assert/strict";
import {
  accionesDisponibles,
  paso,
  rolDe,
  siguienteAccion,
  soles,
  type GarantiaFlujo,
  type EstadoFlujo,
} from "./flujo.ts";

const U = 10_000_000n;
const DUENO = "GDUENO";
const INQ = "GINQUILINO";
const ARB = "GARBITRO";
const T0 = 1_000_000n; // "ahora" base de los tests
const PLAZO = 180n;

function garantia(tag: EstadoFlujo, over: Partial<GarantiaFlujo> = {}): GarantiaFlujo {
  return {
    dueno: DUENO,
    estado: { tag },
    saldo: 6712n * U,
    reclamado: 500n * U,
    salida_en: T0,
    reclamo_en: T0,
    disputa_en: T0,
    terminos: {
      inquilino: INQ,
      arbitro: ARB,
      monto: 6712n * U,
      renta: 3356n * U,
      fin_contrato: T0 + 86_400n * 30n,
      plazos: { reclamo: PLAZO, respuesta: PLAZO, arbitro: PLAZO },
    },
    ...over,
  };
}

// ---------- utilidades ----------

test("soles formatea con miles y centavos", () => {
  assert.equal(soles(3600n * U), "S/ 3,600.00");
  assert.equal(soles(0n), "S/ 0.00");
  assert.equal(soles(-5n * U), "-S/ 5.00");
});

test("rolDe distingue a las tres partes y al observador", () => {
  const g = garantia("Creada");
  assert.equal(rolDe(g, DUENO), "propietario");
  assert.equal(rolDe(g, INQ), "inquilino");
  assert.equal(rolDe(g, ARB), "árbitro");
  assert.equal(rolDe(g, "GOTRO"), "observador");
  assert.equal(rolDe(g, undefined), "observador");
});

test("paso: posición en la línea de tiempo", () => {
  assert.equal(paso("Creada"), 0);
  assert.equal(paso("Activa"), 1);
  assert.equal(paso("EnSalida"), 2);
  assert.equal(paso("Reclamada"), 2);
  assert.equal(paso("EnDisputa"), 2);
  assert.equal(paso("Cerrada"), 3);
  assert.equal(paso("Cancelada"), -1);
});

// ---------- Creada ----------

test("Creada: el inquilino deposita el monto", () => {
  const r = siguienteAccion(garantia("Creada"), "inquilino", T0, {});
  assert.equal(r.accion, "depositar");
  assert.equal(r.etiqueta, "Depositar S/ 6,712.00");
  assert.equal(r.esperando, undefined);
});

test("Creada: el propietario espera al inquilino y cancelar queda como opción", () => {
  const g = garantia("Creada");
  const r = siguienteAccion(g, "propietario", T0, {});
  assert.equal(r.accion, "ninguna");
  assert.match(r.esperando?.texto ?? "", /inquilino/);
  assert.deepEqual(
    accionesDisponibles(g, "propietario", T0, {}).map((a) => [a.accion, a.principal]),
    [["cancelar", false], ["extender", false]],
  );
});

test("Creada: árbitro y observador no tienen acción principal", () => {
  for (const rol of ["árbitro", "observador"] as const) {
    const r = siguienteAccion(garantia("Creada"), rol, T0, {});
    assert.equal(r.accion, "ninguna");
    assert.equal(r.esperando, undefined);
  }
});

// ---------- Activa ----------

test("Activa antes del fin: nadie tiene que hacer nada y la salida anticipada queda como opción", () => {
  for (const rol of ["propietario", "inquilino"] as const) {
    const r = siguienteAccion(garantia("Activa"), rol, T0, {});
    assert.equal(r.accion, "ninguna");
    const todas = accionesDisponibles(garantia("Activa"), rol, T0, {}).map((a) => a.accion);
    assert.ok(todas.includes("proponer_salida"));
  }
});

test("Activa con salida o prórroga vencidas: no se ofrece confirmarlas ni se espera", () => {
  const g = garantia("Activa");
  const tarde = T0 + 86_400n + 1n;
  const extra = { salida: { propone: DUENO, en: T0 }, prorroga: { propone: DUENO, nuevo_fin: g.terminos.fin_contrato + 86_400n, en: T0 } };
  const todas = accionesDisponibles(g, "inquilino", tarde, extra).map((a) => a.accion);
  assert.ok(!todas.includes("confirmar_salida"));
  assert.ok(!todas.includes("aceptar_prorroga"));
  const d = siguienteAccion(g, "propietario", tarde, extra);
  assert.equal(d.esperando, undefined);
});

test("Activa con salida justo en el límite todavía se puede confirmar", () => {
  const g = garantia("Activa");
  const r = siguienteAccion(g, "inquilino", T0 + 86_400n, { salida: { propone: DUENO, en: T0 } });
  assert.equal(r.accion, "confirmar_salida");
});

test("Activa después del fin: se registra la salida", () => {
  const g = garantia("Activa");
  const ahora = g.terminos.fin_contrato + 1n;
  const r = siguienteAccion(g, "inquilino", ahora, {});
  assert.equal(r.accion, "registrar_salida");
});

test("Activa con salida propuesta por la otra parte: confirmar salida", () => {
  const g = garantia("Activa");
  const r = siguienteAccion(g, "inquilino", T0, { salida: { propone: DUENO, en: T0 } });
  assert.equal(r.accion, "confirmar_salida");
  assert.equal(r.etiqueta, "Confirmar salida");
  const d = siguienteAccion(g, "propietario", T0, { salida: { propone: INQ, en: T0 } });
  assert.equal(d.accion, "confirmar_salida");
});

test("Activa con salida propuesta por mí: espera a la otra parte con cuenta regresiva", () => {
  const g = garantia("Activa");
  const r = siguienteAccion(g, "propietario", T0, { salida: { propone: DUENO, en: T0 } });
  assert.equal(r.accion, "ninguna");
  assert.match(r.esperando?.texto ?? "", /inquilino/);
  // La propuesta dura al menos un día (o el plazo de respuesta, si es mayor).
  assert.equal(r.esperando?.hasta, T0 + 86_400n);
});

test("Activa con prórroga de la otra parte y sin salida: aceptar prórroga primero", () => {
  const g = garantia("Activa");
  const fin = T0 + 999n;
  const r = siguienteAccion(g, "inquilino", T0, { prorroga: { propone: DUENO, nuevo_fin: fin, en: T0 } });
  assert.equal(r.accion, "aceptar_prorroga");
  assert.match(r.etiqueta, /prórroga/i);
});

test("Activa: proponer prórroga y registrar salida siempre quedan en las opciones", () => {
  const g = garantia("Activa");
  const todas = accionesDisponibles(g, "inquilino", T0, { salida: { propone: DUENO, en: T0 } }).map((a) => a.accion);
  assert.ok(todas.includes("proponer_prorroga"));
  assert.ok(todas.includes("proponer_salida"));
  assert.ok(todas.includes("confirmar_salida"));
  assert.ok(todas.includes("extender"));
});

test("Activa: el árbitro no tiene acción principal", () => {
  assert.equal(siguienteAccion(garantia("Activa"), "árbitro", T0, {}).accion, "ninguna");
});

// ---------- EnSalida ----------

test("EnSalida dentro del plazo: el propietario da conformidad y puede reclamar", () => {
  const g = garantia("EnSalida");
  const r = siguienteAccion(g, "propietario", T0 + 10n, {});
  assert.equal(r.accion, "dar_conformidad");
  const otras = accionesDisponibles(g, "propietario", T0 + 10n, {}).map((a) => a.accion);
  assert.ok(otras.includes("reclamar"));
});

test("EnSalida dentro del plazo: el inquilino espera al propietario hasta el vencimiento", () => {
  const r = siguienteAccion(garantia("EnSalida"), "inquilino", T0 + 10n, {});
  assert.equal(r.accion, "ninguna");
  assert.match(r.esperando?.texto ?? "", /propietario/);
  assert.equal(r.esperando?.hasta, T0 + PLAZO);
});

test("EnSalida vencido: cualquiera devuelve la garantía", () => {
  const g = garantia("EnSalida");
  for (const rol of ["propietario", "inquilino", "árbitro", "observador"] as const) {
    const r = siguienteAccion(g, rol, T0 + PLAZO + 1n, {});
    assert.equal(r.accion, "devolver_sin_reclamo", rol);
    assert.equal(r.etiqueta, "Devolver garantía");
  }
  const dueno = accionesDisponibles(g, "propietario", T0 + PLAZO + 1n, {}).map((a) => a.accion);
  assert.ok(!dueno.includes("reclamar"), "con el plazo vencido ya no se puede reclamar");
});

test("EnSalida en el último segundo del plazo todavía no está vencido", () => {
  const r = siguienteAccion(garantia("EnSalida"), "propietario", T0 + PLAZO, {});
  assert.equal(r.accion, "dar_conformidad");
});

// ---------- Reclamada ----------

test("Reclamada: el inquilino acepta (principal) o disputa (opción)", () => {
  const g = garantia("Reclamada");
  const r = siguienteAccion(g, "inquilino", T0 + 1n, {});
  assert.equal(r.accion, "aceptar_reclamo");
  assert.equal(r.etiqueta, "Aceptar reclamo de S/ 500.00");
  const otras = accionesDisponibles(g, "inquilino", T0 + 1n, {});
  const disputar = otras.find((a) => a.accion === "disputar");
  assert.ok(disputar);
  assert.equal(disputar.principal, false);
});

test("Reclamada: el propietario espera al inquilino con cuenta regresiva", () => {
  const r = siguienteAccion(garantia("Reclamada"), "propietario", T0 + 1n, {});
  assert.equal(r.accion, "ninguna");
  assert.equal(r.esperando?.texto, "Esperando al inquilino…");
  assert.equal(r.esperando?.hasta, T0 + PLAZO);
});

test("Reclamada vencida: cualquiera ejecuta el reclamo firme", () => {
  const g = garantia("Reclamada");
  const r = siguienteAccion(g, "propietario", T0 + PLAZO + 1n, {});
  assert.equal(r.accion, "ejecutar_reclamo_firme");
  const inq = accionesDisponibles(g, "inquilino", T0 + PLAZO + 1n, {}).map((a) => a.accion);
  assert.ok(!inq.includes("disputar"));
  assert.ok(!inq.includes("proponer_acuerdo"), "el inquilino ya no puede proponer acuerdo fuera de plazo");
});

test("Reclamada vencida: el botón dice qué pasa con el dinero según quién lo ve", () => {
  const g = garantia("Reclamada");
  const tarde = T0 + PLAZO + 1n;
  assert.match(siguienteAccion(g, "inquilino", tarde, {}).etiqueta, /^Pagar lo reclamado/);
  assert.match(siguienteAccion(g, "propietario", tarde, {}).etiqueta, /^Cobrar lo reclamado/);
  assert.equal(siguienteAccion(g, "observador", tarde, {}).etiqueta, "Ejecutar el reclamo");
});

test("Reclamada con acuerdo de la otra parte: aceptar acuerdo pasa adelante", () => {
  const g = garantia("Reclamada");
  const acuerdo = { propone: DUENO, al_dueno: 300n * U };
  const r = siguienteAccion(g, "inquilino", T0 + 1n, { acuerdo });
  assert.equal(r.accion, "aceptar_acuerdo");
  assert.match(r.etiqueta, /S\/ 300\.00/);
  // Si el acuerdo es mío, sigue la acción normal.
  const mio = siguienteAccion(g, "propietario", T0 + 1n, { acuerdo });
  assert.equal(mio.accion, "ninguna");
});

// ---------- EnDisputa ----------

test("EnDisputa: el árbitro emite el laudo; las partes esperan al árbitro", () => {
  const g = garantia("EnDisputa");
  assert.equal(siguienteAccion(g, "árbitro", T0 + 1n, {}).accion, "laudar");
  const inq = siguienteAccion(g, "inquilino", T0 + 1n, {});
  assert.equal(inq.accion, "ninguna");
  assert.match(inq.esperando?.texto ?? "", /árbitro/);
  assert.equal(inq.esperando?.hasta, T0 + PLAZO);
});

test("EnDisputa vencida: se devuelve todo al inquilino sin laudo", () => {
  const g = garantia("EnDisputa");
  for (const rol of ["propietario", "inquilino", "árbitro"] as const) {
    assert.equal(siguienteAccion(g, rol, T0 + PLAZO + 1n, {}).accion, "liquidar_sin_laudo", rol);
  }
});

test("EnDisputa con acuerdo de la otra parte: el propietario lo acepta", () => {
  const g = garantia("EnDisputa");
  const r = siguienteAccion(g, "propietario", T0 + 1n, { acuerdo: { propone: INQ, al_dueno: 100n * U } });
  assert.equal(r.accion, "aceptar_acuerdo");
});

// ---------- Terminales ----------

test("Cerrada y Cancelada: no hay nada que hacer", () => {
  for (const tag of ["Cerrada", "Cancelada"] as const) {
    for (const rol of ["propietario", "inquilino", "árbitro", "observador"] as const) {
      const r = siguienteAccion(garantia(tag), rol, T0, {});
      assert.equal(r.accion, "ninguna");
      assert.equal(r.esperando, undefined);
      assert.deepEqual(accionesDisponibles(garantia(tag), rol, T0, {}), []);
    }
  }
});
