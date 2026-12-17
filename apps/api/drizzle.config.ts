import { defineConfig } from "drizzle-kit";

// Solo para generar migraciones (`pnpm --filter @fortinero/api db:generate`).
// Aplicarlas es tarea de `src/database/migrate.ts`.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/database/schema/index.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL ?? "postgresql://localhost:5432/fortinero" },
});
