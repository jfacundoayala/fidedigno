import { defineConfig } from "vite";

export default defineConfig({
  // El módulo de verificación vive en una carpeta hermana.
  server: { port: 5173, fs: { allow: [".."] } },
});
