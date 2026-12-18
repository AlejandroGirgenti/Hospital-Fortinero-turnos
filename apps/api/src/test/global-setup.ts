import path from "node:path";
import { Client } from "pg";
import { runMigrations } from "../database/migrations";

declare module "vitest" {
  export interface ProvidedContext {
    /** Vacía si no hay PostgreSQL disponible: las pruebas con base de datos se omiten. */
    testDatabaseUrl: string;
  }
}

/**
 * Crea una base temporal con las migraciones aplicadas y la elimina al terminar.
 * Se activa con `TEST_DATABASE_URL`, que apunta a cualquier base del servidor
 * (el usuario necesita permiso para crear bases).
 */
export default async function setup({
  provide,
}: {
  provide: (key: "testDatabaseUrl", value: string) => void;
}) {
  // Lee el .env de la raíz del repo, si existe, sin pisar variables que ya estén definidas.
  try {
    process.loadEnvFile(path.resolve(__dirname, "../../../../.env"));
  } catch {
    // Sin .env: se usa solo lo que haya en el entorno.
  }

  const adminUrl = process.env.TEST_DATABASE_URL;
  if (!adminUrl) {
    if (process.env.CI) {
      throw new Error(
        "En la CI hace falta TEST_DATABASE_URL: no se pueden omitir las pruebas de base de datos.",
      );
    }
    console.warn(
      "\n⚠ TEST_DATABASE_URL no está definida: se omiten las pruebas con base de datos.\n",
    );
    provide("testDatabaseUrl", "");
    return;
  }

  const name = `fortinero_test_${process.pid}_${Date.now()}`;
  const admin = new Client({ connectionString: adminUrl });
  try {
    await admin.connect();
  } catch (error) {
    throw new Error(
      "No se pudo conectar a TEST_DATABASE_URL. Levantá PostgreSQL (pnpm infra:up) o " +
        "comentá esa variable en .env para omitir las pruebas con base de datos.\n" +
        `Detalle: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  await admin.query(`CREATE DATABASE ${name}`);

  const url = new URL(adminUrl);
  url.pathname = `/${name}`;
  await runMigrations(url.toString());
  provide("testDatabaseUrl", url.toString());

  return async () => {
    await admin.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
    await admin.end();
  };
}
