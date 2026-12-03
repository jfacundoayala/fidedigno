// Arma la extensión en dist/ y la página de prueba en preview/.
//
//   node build.mjs           compila
//   node build.mjs --serve   compila y sirve la página de prueba en el puerto 5174

import { build } from "esbuild";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { crc32, deflateSync } from "node:zlib";

const common = { bundle: true, format: "iife", target: "chrome111", platform: "browser", logLevel: "info" };

await mkdir("dist/icons", { recursive: true });
await build({
  ...common,
  entryPoints: ["src/background.ts", "src/content.ts", "src/injected.ts"],
  outdir: "dist",
  minify: true,
});
await build({ ...common, entryPoints: ["src/preview.ts"], outfile: "preview/preview.js" });
await copyFile("manifest.json", "dist/manifest.json");
for (const size of [16, 48, 128]) await writeFile(`dist/icons/${size}.png`, icon(size));

/** Ícono: un anillo verde sobre fondo oscuro, como el medidor del panel. */
function icon(size) {
  const row = size * 4 + 1;
  const raw = Buffer.alloc(row * size);
  const center = (size - 1) / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const distance = Math.hypot(x - center, y - center) / (size / 2);
      const angle = (Math.atan2(x - center, center - y) + 2 * Math.PI) % (2 * Math.PI);
      let color = [0, 0, 0, 0];
      if (distance <= 1) color = [17, 21, 28, 255];
      if (distance > 0.52 && distance <= 0.82) color = angle < 2 * Math.PI * 0.78 ? [61, 220, 151, 255] : [43, 51, 64, 255];
      raw.set(color, y * row + 1 + x * 4);
    }
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 6, 0, 0, 0], 8); // 8 bits por canal, RGBA
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

if (process.argv.includes("--serve")) {
  const files = { "/": ["preview/index.html", "text/html"], "/preview.js": ["preview/preview.js", "text/javascript"] };
  createServer((request, response) => {
    serve(request, response).catch(() => response.writeHead(502).end());
  }).listen(5174, "127.0.0.1", () => console.log("Página de prueba en http://localhost:5174"));

  async function serve(request, response) {
    // La página de prueba manda acá su transacción de ejemplo, para no enviarla a la red.
    if (request.method === "POST") {
      // Respuestas de ejemplo, con la forma que devuelve la red al rechazar un envío
      // (secuencia vieja) o cuando una transacción falla al ejecutarse (recursos).
      const cases = {
        "/rpc?caso=secuencia": { status: "ERROR", errorResultXdr: "AAAAAAAAAGT////7AAAAAA==" },
        "/rpc?caso=recursos": { status: "FAILED", resultXdr: "AAAAAAAAAGT/////AAAAAQAAAAAAAAAY/////QAAAAA=" },
      };
      const result = cases[request.url ?? ""] ?? {};
      response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ jsonrpc: "2.0", id: 1, result }));
      return;
    }
    // El explorador no acepta consultas desde una página: se piden desde acá.
    if (request.url?.startsWith("/explorer/")) {
      const upstream = await fetch(`https://api.stellar.expert${request.url}`);
      response.writeHead(upstream.status, { "content-type": "application/json" }).end(await upstream.text());
      return;
    }
    const file = files[request.url ?? ""];
    if (!file) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { "content-type": `${file[1]}; charset=utf-8` }).end(await readFile(file[0]));
  }
}
