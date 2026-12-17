import type { INestApplication, Type } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { sql } from "drizzle-orm";
import { inject } from "vitest";
import { AppModule } from "../app.module";
import { hashPassword } from "../auth/password-hasher";
import { configureApp } from "../configure-app";
import { loadEnv, type Env } from "../config/env";
import { DB, type Database } from "../database/database.module";
import { users } from "../database/schema";
import type { Role } from "@fortinero/schemas";

export const TEST_ORIGIN = "http://localhost:5173";
export const TEST_PASSWORD = "Clave-de-prueba-2026!";

/** `true` si hay una base de datos de pruebas (ver `global-setup.ts`). */
export const hasDatabase = (): boolean => inject("testDatabaseUrl") !== "";

export function testEnv(overrides: Record<string, string> = {}): Env {
  return loadEnv({
    NODE_ENV: "test",
    // Si no hay base, el pool no llega a conectarse: las pruebas sin base no la usan.
    DATABASE_URL: inject("testDatabaseUrl") || "postgresql://localhost:5432/sin_base",
    REDIS_URL: "redis://localhost:6379",
    JWT_SECRET: "dev-secreto-solo-para-pruebas-automaticas",
    CORS_ORIGINS: TEST_ORIGIN,
    ...overrides,
  });
}

export async function createTestApp(
  options: { env?: Record<string, string>; controllers?: Type[] } = {},
): Promise<INestApplication> {
  const env = testEnv(options.env);
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule.forRoot(env)],
    controllers: options.controllers ?? [],
  }).compile();
  const app = moduleRef.createNestApplication();
  configureApp(app, env);
  await app.init();
  return app;
}

export const getDb = (app: INestApplication): Database => app.get<Database>(DB);

/** Vacía todas las tablas entre pruebas. */
export async function resetDatabase(db: Database): Promise<void> {
  await db.execute(sql`TRUNCATE TABLE
    audit_log, refresh_tokens, appointments, practitioner_schedules, practitioners,
    patients, specialties, users RESTART IDENTITY CASCADE`);
}

// Calcular un hash de scrypt cuesta ~100 ms: se hace una sola vez por contraseña de prueba.
const hashCache = new Map<string, Promise<string>>();
const hashOnce = (password: string) => {
  let hash = hashCache.get(password);
  if (!hash) hashCache.set(password, (hash = hashPassword(password)));
  return hash;
};

export async function createUser(
  db: Database,
  input: { email: string; role: Role; fullName?: string; password?: string },
) {
  const [user] = await db
    .insert(users)
    .values({
      email: input.email,
      role: input.role,
      fullName: input.fullName ?? "Persona de prueba",
      passwordHash: await hashOnce(input.password ?? TEST_PASSWORD),
    })
    .returning();
  return user!;
}
