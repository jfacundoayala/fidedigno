// Modo demo: dos cuentas de prueba (Propietario e Inquilino) guardadas en este
// navegador, para recorrer todo el flujo sin billetera. Solo lógica pura: la
// generación de claves y la firma viven en chain.ts.

export type RolDemo = "propietario" | "inquilino";

/** Claves secretas de Testnet (nunca de mainnet) y la cuenta que se está viendo. */
export interface EstadoDemo {
  propietario: string;
  inquilino: string;
  activo: RolDemo;
}

export const CLAVE_DEMO = "fidedigno-demo";
export const ROLES_DEMO: readonly RolDemo[] = ["propietario", "inquilino"];

/** Una clave secreta de Stellar: S + 55 caracteres base32. */
export const esSecreto = (s: unknown): s is string => typeof s === "string" && /^S[A-Z2-7]{55}$/.test(s);

export function otroRol(r: RolDemo): RolDemo {
  return r === "propietario" ? "inquilino" : "propietario";
}

export function etiquetaRol(r: RolDemo): string {
  return r === "propietario" ? "Propietario" : "Inquilino";
}

/** Lee lo guardado. Devuelve undefined si falta algo o no es válido (se generan claves nuevas). */
export function parsearDemo(json: string | null | undefined): EstadoDemo | undefined {
  if (!json) return undefined;
  try {
    const o = JSON.parse(json) as Partial<EstadoDemo> | null;
    if (!o || !esSecreto(o.propietario) || !esSecreto(o.inquilino)) return undefined;
    if (o.propietario === o.inquilino) return undefined;
    return {
      propietario: o.propietario,
      inquilino: o.inquilino,
      activo: o.activo === "inquilino" ? "inquilino" : "propietario",
    };
  } catch {
    return undefined;
  }
}

export function serializarDemo(e: EstadoDemo): string {
  return JSON.stringify({ propietario: e.propietario, inquilino: e.inquilino, activo: e.activo });
}

/** Cambia de cuenta sin mutar el estado anterior. */
export function cambiarRol(e: EstadoDemo, rol: RolDemo): EstadoDemo {
  return e.activo === rol ? e : { ...e, activo: rol };
}

export function secretoActivo(e: EstadoDemo): string {
  return e[e.activo];
}
