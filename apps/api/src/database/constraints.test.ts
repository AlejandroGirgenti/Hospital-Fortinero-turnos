import type { INestApplication } from "@nestjs/common";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestApp, createUser, getDb, hasDatabase, resetDatabase } from "../test/test-app";
import {
  CHECK_VIOLATION,
  EXCLUSION_VIOLATION,
  UNIQUE_VIOLATION,
  pgErrorCode,
} from "../test/pg-error";
import type { Database } from "./database.module";
import { appointments, patients, practitioners, specialties } from "./schema";

const at = (time: string) => new Date(`2026-12-21T${time}:00.000Z`);

describe.skipIf(!hasDatabase())("restricciones de la base de datos", () => {
  let app: INestApplication;
  let db: Database;
  let practitionerId: string;
  let otherPractitionerId: string;
  let patientId: string;
  let otherPatientId: string;

  beforeAll(async () => {
    app = await createTestApp();
    db = getDb(app);
  });
  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    await resetDatabase(db);
    const [specialty] = await db.insert(specialties).values({ name: "Cardiología" }).returning();
    const makePractitioner = async (email: string, license: string) => {
      const user = await createUser(db, { email, role: "practitioner" });
      const [row] = await db
        .insert(practitioners)
        .values({ userId: user.id, specialtyId: specialty!.id, licenseNumber: license })
        .returning();
      return row!.id;
    };
    practitionerId = await makePractitioner("a@example.com", "MP-1");
    otherPractitionerId = await makePractitioner("b@example.com", "MP-2");

    const [p1, p2] = await db
      .insert(patients)
      .values([
        { fullName: "Paciente Uno", documentNumber: "1", birthDate: "1990-01-01" },
        { fullName: "Paciente Dos", documentNumber: "2", birthDate: "1991-01-01" },
      ])
      .returning();
    patientId = p1!.id;
    otherPatientId = p2!.id;
  });

  const book = (
    overrides: Partial<typeof appointments.$inferInsert> & { startsAt: Date; endsAt: Date },
  ) => db.insert(appointments).values({ patientId, practitionerId, ...overrides });

  it("rechaza dos turnos que se solapan para el mismo profesional", async () => {
    await book({ startsAt: at("10:00"), endsAt: at("10:30") });
    const error = await book({
      patientId: otherPatientId,
      startsAt: at("10:15"),
      endsAt: at("10:45"),
    }).catch((e: unknown) => e);
    expect(pgErrorCode(error)).toBe(EXCLUSION_VIOLATION);
  });

  it("rechaza dos solicitudes simultáneas por el mismo horario: solo una gana", async () => {
    const attempts = await Promise.allSettled(
      [patientId, otherPatientId].map((id) =>
        book({ patientId: id, startsAt: at("11:00"), endsAt: at("11:30") }),
      ),
    );
    const outcomes = attempts.map((attempt) => attempt.status);
    expect(outcomes.filter((status) => status === "fulfilled")).toHaveLength(1);
    const failure = attempts.find((attempt) => attempt.status === "rejected");
    expect(pgErrorCode((failure as PromiseRejectedResult).reason)).toBe(EXCLUSION_VIOLATION);
  });

  it("permite turnos contiguos: uno puede empezar cuando termina el anterior", async () => {
    await book({ startsAt: at("10:00"), endsAt: at("10:30") });
    await expect(
      book({ patientId: otherPatientId, startsAt: at("10:30"), endsAt: at("11:00") }),
    ).resolves.toBeDefined();
  });

  it("permite el mismo horario con otro profesional", async () => {
    await book({ startsAt: at("10:00"), endsAt: at("10:30") });
    await expect(
      book({
        patientId: otherPatientId,
        practitionerId: otherPractitionerId,
        startsAt: at("10:00"),
        endsAt: at("10:30"),
      }),
    ).resolves.toBeDefined();
  });

  it("un turno cancelado libera el horario", async () => {
    await book({ startsAt: at("10:00"), endsAt: at("10:30"), status: "cancelled" });
    await expect(
      book({ patientId: otherPatientId, startsAt: at("10:00"), endsAt: at("10:30") }),
    ).resolves.toBeDefined();
  });

  it("un paciente no puede estar en dos turnos a la vez, ni con distintos profesionales", async () => {
    await book({ startsAt: at("10:00"), endsAt: at("10:30") });
    const error = await book({
      practitionerId: otherPractitionerId,
      startsAt: at("10:00"),
      endsAt: at("10:30"),
    }).catch((e: unknown) => e);
    expect(pgErrorCode(error)).toBe(EXCLUSION_VIOLATION);
  });

  it("rechaza un turno que termina antes de empezar", async () => {
    const error = await book({ startsAt: at("10:30"), endsAt: at("10:00") }).catch(
      (e: unknown) => e,
    );
    expect(pgErrorCode(error)).toBe(CHECK_VIOLATION);
  });

  it("no admite correos con mayúsculas ni duplicados", async () => {
    const upper = await createUser(db, { email: "MAYUS@example.com", role: "patient" }).catch(
      (e: unknown) => e,
    );
    expect(pgErrorCode(upper)).toBe(CHECK_VIOLATION);

    await createUser(db, { email: "unico@example.com", role: "patient" });
    const duplicate = await createUser(db, { email: "unico@example.com", role: "patient" }).catch(
      (e: unknown) => e,
    );
    expect(pgErrorCode(duplicate)).toBe(UNIQUE_VIOLATION);
  });
});
