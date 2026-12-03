// Extrae de la página el texto donde puede haber IDs de contrato.

const CANDIDATE = /C[A-Z2-7]{55}/g;

/**
 * Devuelve los posibles IDs de contrato del documento, separados por espacios.
 * Mira el HTML completo, así incluye atributos, enlaces y scripts en línea.
 * La validación del ID la hace el servicio de fondo.
 */
export function candidateText(doc: Document): string {
  const html = doc.documentElement.outerHTML;
  return [...new Set(html.match(CANDIDATE) ?? [])].sort().join(" ");
}
