import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cambiarRol,
  esSecreto,
  etiquetaRol,
  otroRol,
  parsearDemo,
  secretoActivo,
  serializarDemo,
  type EstadoDemo,
} from "./demo.ts";

const S1 = "S" + "A".repeat(55);
const S2 = "S" + "B".repeat(55);
const base: EstadoDemo = { propietario: S1, inquilino: S2, activo: "propietario" };

test("esSecreto acepta claves S… de 56 caracteres y rechaza lo demás", () => {
  assert.equal(esSecreto(S1), true);
  assert.equal(esSecreto("G" + "A".repeat(55)), false);
  assert.equal(esSecreto("S123"), false);
  assert.equal(esSecreto(undefined), false);
});

test("serializar y parsear dan el mismo estado", () => {
  assert.deepEqual(parsearDemo(serializarDemo({ ...base, activo: "inquilino" })), { ...base, activo: "inquilino" });
});

test("parsear descarta lo roto o incompleto", () => {
  assert.equal(parsearDemo(null), undefined);
  assert.equal(parsearDemo("no es json"), undefined);
  assert.equal(parsearDemo(JSON.stringify({ propietario: S1 })), undefined);
  assert.equal(parsearDemo(JSON.stringify({ propietario: S1, inquilino: S1 })), undefined);
  assert.equal(parsearDemo(JSON.stringify({ propietario: "x", inquilino: S2 })), undefined);
});

test("un rol activo desconocido vuelve a propietario", () => {
  assert.equal(parsearDemo(JSON.stringify({ propietario: S1, inquilino: S2, activo: "otro" }))?.activo, "propietario");
});

test("cambiarRol no muta y elige la clave correcta", () => {
  const i = cambiarRol(base, "inquilino");
  assert.equal(base.activo, "propietario");
  assert.equal(i.activo, "inquilino");
  assert.equal(secretoActivo(i), S2);
  assert.equal(secretoActivo(base), S1);
  assert.equal(cambiarRol(base, "propietario"), base);
});

test("otroRol y etiquetaRol", () => {
  assert.equal(otroRol("propietario"), "inquilino");
  assert.equal(otroRol("inquilino"), "propietario");
  assert.equal(etiquetaRol("inquilino"), "Inquilino");
});
