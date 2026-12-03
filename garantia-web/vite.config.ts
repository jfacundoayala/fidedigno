import { defineConfig, type Plugin } from "vite";

/**
 * Mete la hoja de estilos principal dentro del HTML. Pesa unos 5 KB
 * comprimida y así el primer pintado no espera otro viaje a la red.
 */
function cssEnLinea(): Plugin {
  return {
    name: "css-en-linea",
    apply: "build",
    enforce: "post",
    transformIndexHtml: {
      order: "post",
      handler(html, ctx) {
        const bundle = ctx.bundle;
        if (!bundle) return html;
        for (const [nombre, archivo] of Object.entries(bundle)) {
          if (archivo.type !== "asset" || !/^assets\/index-[^/]+\.css$/.test(nombre)) continue;
          const link = new RegExp(`<link rel="stylesheet"[^>]*href="/${nombre.replace(/[.]/g, "\.")}"[^>]*>`);
          if (!link.test(html)) continue;
          html = html.replace(link, () => `<style>${String(archivo.source)}</style>`);
          delete bundle[nombre];
        }
        return html;
      },
    },
  };
}

export default defineConfig({
  // Algunas dependencias de las billeteras esperan `global`.
  define: { global: "globalThis" },
  server: { port: 5175 },
  build: { sourcemap: true },
  plugins: [cssEnLinea()],
});
