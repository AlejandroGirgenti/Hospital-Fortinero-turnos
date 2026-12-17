import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { loadEnv } from "../config/env";
import { DEFAULT_SEED_PASSWORD, seed } from "./seed";
import * as schema from "./schema";

async function main(): Promise<void> {
  const env = loadEnv(process.env);
  // Los datos de ejemplo llevan contraseñas conocidas: jamás deben llegar a producción.
  if (env.NODE_ENV === "production") {
    throw new Error("El seed de datos ficticios no se ejecuta en producción.");
  }

  const pool = new Pool({ connectionString: env.DATABASE_URL, max: 1 });
  try {
    await seed(drizzle(pool, { schema }), process.env.SEED_PASSWORD ?? DEFAULT_SEED_PASSWORD);
    console.warn("Datos de ejemplo cargados.");
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
