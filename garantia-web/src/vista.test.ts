import { test } from "node:test";
import assert from "node:assert/strict";
import { cuentaCorta, turnoDe, vistaBoveda, type GarantiaVista } from "./vista.ts";
import type { EstadoFlujo } from "./flujo.ts";

const U = 10_000_000n;
const T0 = 1_000_000n;

function g(tag: EstadoFlujo, over: Partial<GarantiaVista> = {}): GarantiaVista {
  return {
    dueno: "GDUENO",
    estado: { tag },
    saldo: 6712n * U,
    reclamado: 0n,
    salida_en: T0,
    reclamo_en: T0,
    disputa_en: T0,
    pagado_dueno: 0n,
    devuelto_inquilino: 0n,
    terminos: {
      inquilino: "GINQ",
      arbitro: "GARB",
      monto: 6712n * U,
      renta: 3356n * U,
      fin_contrato: T0 + 1000n,
      plazos: { reclamo: 180n, respuesta: 180n, arbitro: 180n },
    },
    ...over,
  };
}

test("la bóveda está vacía antes del depósito y llena después", () => {
  assert.equal(vistaBoveda(g("Creada", { saldo: 0n })).llenadoBp, 0);
  assert.equal(vistaBoveda(g("Creada")).fase, "vacia");
  const v = vistaBoveda(g("Activa"));
  assert.equal(v.fase, "guardada");
  assert.equal(v.llenadoBp, 10_000);
  assert.equal(v.abierta, false);
});

test("las fases intermedias siguen al estado", () => {
  assert.equal(vistaBoveda(g("EnSalida")).fase, "en-salida");
  assert.equal(vistaBoveda(g("Reclamada")).fase, "reclamo");
  assert.equal(vistaBoveda(g("EnDisputa")).fase, "disputa");
  assert.equal(vistaBoveda(g("Cancelada")).fase, "cancelada");
});

test("una garantía devuelta completa abre la puerta y todo vuelve al inquilino", () => {
  const v = vistaBoveda(g("Cerrada", { saldo: 0n, devuelto_inquilino: 6712n * U }));
  assert.equal(v.fase, "devuelta");
  assert.equal(v.abierta, true);
  assert.equal(v.inquilinoBp, 10_000);
  assert.equal(v.duenoBp, 0);
});

test("un reclamo parcial reparte entre las dos partes y suma 100%", () => {
  const v = vistaBoveda(g("Cerrada", { saldo: 0n, pagado_dueno: 1678n * U, devuelto_inquilino: 5034n * U }));
  assert.equal(v.fase, "dividida");
  assert.equal(v.duenoBp, 2500);
  assert.equal(v.inquilinoBp, 7500);
  assert.equal(v.duenoBp + v.inquilinoBp, 10_000);
});

test("un reclamo que no da puntos base exactos conserva los montos exactos de cada parte", () => {
  const v = vistaBoveda(g("Cerrada", { saldo: 0n, pagado_dueno: 500n * U, devuelto_inquilino: 6212n * U }));
  assert.equal(v.duenoMonto, 500n * U);
  assert.equal(v.inquilinoMonto, 6212n * U);
});

test("si todo va al propietario, la fase es dividida con 100% al propietario", () => {
  const v = vistaBoveda(g("Cerrada", { saldo: 0n, pagado_dueno: 6712n * U }));
  assert.equal(v.fase, "dividida");
  assert.equal(v.duenoBp, 10_000);
  assert.equal(v.inquilinoBp, 0);
});

test("turno: el inquilino deposita primero", () => {
  const t = turnoDe(g("Creada"), {}, T0);
  assert.equal(t.de, "inquilino");
  assert.equal(t.plazo, undefined);
});

test("turno: alquiler en curso no es de nadie", () => {
  assert.equal(turnoDe(g("Activa"), {}, T0).de, null);
});

test("turno: salida propuesta por el propietario espera al inquilino", () => {
  const t = turnoDe(g("Activa"), { salida: { propone: "GDUENO", en: T0 } }, T0 + 10n);
  assert.equal(t.de, "inquilino");
  assert.ok(t.plazo);
});

test("turno: en salida es del propietario hasta que vence el plazo, luego de cualquiera", () => {
  const dentro = turnoDe(g("EnSalida"), {}, T0 + 180n);
  assert.equal(dentro.de, "propietario");
  assert.deepEqual(dentro.plazo, { desde: T0, dur: 180n });
  const fuera = turnoDe(g("EnSalida"), {}, T0 + 181n);
  assert.equal(fuera.de, "cualquiera");
  assert.equal(fuera.queHacer, "Devolver la garantía");
});

test("turno: reclamo es del inquilino y disputa del árbitro", () => {
  assert.equal(turnoDe(g("Reclamada"), {}, T0 + 5n).de, "inquilino");
  assert.equal(turnoDe(g("Reclamada"), {}, T0 + 500n).de, "cualquiera");
  assert.equal(turnoDe(g("EnDisputa"), {}, T0 + 5n).de, "árbitro");
  assert.equal(turnoDe(g("EnDisputa"), {}, T0 + 500n).de, "cualquiera");
});

test("turno: cerrada y cancelada no tienen turno", () => {
  assert.equal(turnoDe(g("Cerrada"), {}, T0).de, null);
  assert.equal(turnoDe(g("Cancelada"), {}, T0).de, null);
});

test("cuentaCorta formatea plazos cortos y largos", () => {
  assert.equal(cuentaCorta(161), "2:41");
  assert.equal(cuentaCorta(5), "0:05");
  assert.equal(cuentaCorta(-3), "0:00");
  assert.equal(cuentaCorta(3 * 3600 + 120), "3 h 2 min");
  assert.equal(cuentaCorta(5 * 86_400 + 3600), "5 d 1 h");
});
