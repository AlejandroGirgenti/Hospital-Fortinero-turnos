import swc from "unplugin-swc";
import { defineConfig } from "vitest/config";

// SWC emite los metadatos de decoradores que Nest necesita para inyectar dependencias.
export default defineConfig({
  test: {
    globals: false,
    root: "./",
    include: ["src/**/*.test.ts"],
    globalSetup: ["./src/test/global-setup.ts"],
    // Las pruebas con base de datos comparten una sola base temporal.
    fileParallelism: false,
    testTimeout: 20_000,
  },
  plugins: [swc.vite({ module: { type: "es6" } })],
});
