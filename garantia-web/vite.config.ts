import { defineConfig } from "vite";

export default defineConfig({
  // Algunas dependencias de las billeteras esperan `global`.
  define: { global: "globalThis" },
  server: { port: 5175 },
  build: { sourcemap: true },
});
