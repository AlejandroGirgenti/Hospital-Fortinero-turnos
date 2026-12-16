import { defineConfig } from "tsup";

// La API de Nest compila a CommonJS, por eso el paquete se publica en ESM y CJS.
export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm", "cjs"],
  dts: true,
  clean: true,
  sourcemap: true,
});
