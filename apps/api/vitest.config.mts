import swc from "unplugin-swc";
import { defineConfig } from "vitest/config";

// SWC emite los metadatos de decoradores que Nest necesita para inyectar dependencias.
export default defineConfig({
  test: { globals: false, root: "./", include: ["src/**/*.test.ts"] },
  plugins: [swc.vite({ module: { type: "es6" } })],
});
