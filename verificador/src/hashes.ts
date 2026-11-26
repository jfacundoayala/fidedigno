// Huellas de la evidencia: SHA-256 (exacta) y dHash (perceptual).
//
// Decodificar la imagen queda a cargo de quien llama (por ejemplo, un canvas
// en el navegador). Acá se trabaja con los píxeles ya decodificados.

const HEX = "0123456789abcdef";

export function toHex(bytes: Uint8Array): string {
  let out = "";
  for (const byte of bytes) out += HEX[byte >> 4]! + HEX[byte & 15]!;
  return out;
}

export function fromHex(hex: string): Uint8Array {
  if (!/^([0-9a-f]{2})*$/.test(hex)) throw new Error("Hexadecimal inválido");
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

/** SHA-256 en hexadecimal. */
export async function sha256Hex(data: Uint8Array | string): Promise<string> {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
  return toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes as BufferSource)));
}

/** Convierte píxeles RGBA a luminancia (un byte por píxel). */
export function toGrayscale(rgba: Uint8Array | Uint8ClampedArray): Uint8Array {
  if (rgba.length % 4 !== 0) throw new Error("Se esperaban píxeles RGBA");
  const gray = new Uint8Array(rgba.length / 4);
  for (let i = 0; i < gray.length; i++) {
    const r = rgba[i * 4]!;
    const g = rgba[i * 4 + 1]!;
    const b = rgba[i * 4 + 2]!;
    // Coeficientes enteros de ITU-R BT.601, sin punto flotante.
    gray[i] = Math.floor((r * 299 + g * 587 + b * 114) / 1000);
  }
  return gray;
}

const HASH_WIDTH = 9;
const HASH_HEIGHT = 8;

/**
 * dHash de 64 bits, en hexadecimal (16 caracteres).
 *
 * Reduce la imagen a 9×8 promediando bloques y compara cada celda con la de
 * su derecha. Dos imágenes parecidas dan huellas con pocos bits distintos,
 * aunque se recompriman o se cambie su tamaño.
 */
export function perceptualHash(gray: Uint8Array, width: number, height: number): string {
  if (gray.length !== width * height) throw new Error("Las dimensiones no coinciden con los píxeles");
  if (width < HASH_WIDTH || height < HASH_HEIGHT) throw new Error("La imagen es demasiado chica");

  // Suma y cantidad de píxeles de cada celda: el promedio se compara sin dividir.
  const sums = new Array<number>(HASH_WIDTH * HASH_HEIGHT).fill(0);
  const counts = new Array<number>(HASH_WIDTH * HASH_HEIGHT).fill(0);
  for (let y = 0; y < height; y++) {
    const cellY = Math.floor((y * HASH_HEIGHT) / height);
    for (let x = 0; x < width; x++) {
      const cell = cellY * HASH_WIDTH + Math.floor((x * HASH_WIDTH) / width);
      sums[cell]! += gray[y * width + x]!;
      counts[cell]! += 1;
    }
  }

  let bits = 0n;
  for (let y = 0; y < HASH_HEIGHT; y++) {
    for (let x = 0; x < HASH_WIDTH - 1; x++) {
      const left = y * HASH_WIDTH + x;
      const right = left + 1;
      const brighter = sums[left]! * counts[right]! > sums[right]! * counts[left]!;
      bits = (bits << 1n) | (brighter ? 1n : 0n);
    }
  }
  return bits.toString(16).padStart(16, "0");
}

/** Cantidad de bits distintos entre dos huellas perceptuales. */
export function hammingDistance(a: string, b: string): number {
  let diff = BigInt(`0x${a}`) ^ BigInt(`0x${b}`);
  let count = 0;
  while (diff !== 0n) {
    count += Number(diff & 1n);
    diff >>= 1n;
  }
  return count;
}
