import type { INestApplication } from "@nestjs/common";
import { count } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, getDb, hasDatabase, resetDatabase } from "../test/test-app";
import type { Database } from "./database.module";
import { patients, practitionerSchedules, practitioners, users } from "./schema";
import { seed } from "./seed";

describe.skipIf(!hasDatabase())("seed de datos ficticios", () => {
  let app: INestApplication;
  let db: Database;

  beforeAll(async () => {
    app = await createTestApp();
    db = getDb(app);
    await resetDatabase(db);
  });
  afterAll(async () => {
    await app.close();
  });

  const totals = async () => ({
    users: (await db.select({ n: count() }).from(users))[0]!.n,
    practitioners: (await db.select({ n: count() }).from(practitioners))[0]!.n,
    schedules: (await db.select({ n: count() }).from(practitionerSchedules))[0]!.n,
    patients: (await db.select({ n: count() }).from(patients))[0]!.n,
  });

  it("carga los datos y se puede repetir sin duplicar", async () => {
    await seed(db, "clave-de-prueba-seed");
    const first = await totals();
    expect(first).toEqual({ users: 6, practitioners: 3, schedules: 10, patients: 2 });

    await seed(db, "clave-de-prueba-seed");
    expect(await totals()).toEqual(first);
  });
});
