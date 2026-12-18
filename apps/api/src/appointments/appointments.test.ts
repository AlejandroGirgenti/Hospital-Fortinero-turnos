import type { INestApplication } from "@nestjs/common";
import { HOSPITAL_TIME_ZONE, type AppointmentView, type SlotsResponse } from "@fortinero/schemas";
import { eq } from "drizzle-orm";
import type { Server } from "node:http";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { auditLog, appointments, patients, practitioners, users } from "../database/schema";
import type { Database } from "../database/database.module";
import { seed } from "../database/seed";
import {
  TEST_PASSWORD,
  createTestApp,
  createUser,
  getDb,
  hasDatabase,
  resetDatabase,
} from "../test/test-app";
import { addDays, isoWeekday, utcToZonedDate, zonedDateTimeToUtc } from "./time-zone";

const HOUR = 60 * 60 * 1000;
const TZ = HOSPITAL_TIME_ZONE;

/** Primer día con ese día ISO de la semana, al menos `minDaysAhead` días hacia adelante. */
function nextWeekday(weekday: number, minDaysAhead: number): string {
  let date = addDays(utcToZonedDate(new Date(), TZ), minDaysAhead);
  while (isoWeekday(date) !== weekday) date = addDays(date, 1);
  return date;
}

const at = (date: string, time: string) => zonedDateTimeToUtc(date, time, TZ).toISOString();
const json = <T>(response: { body: unknown }) => response.body as T;
type ErrorBody = { code?: string; message?: string };

describe.skipIf(!hasDatabase())("API de turnos", () => {
  let app: INestApplication;
  let db: Database;
  const server = () => app.getHttpServer() as Server;

  let lucia: string; // Cardiología: lunes, miércoles y viernes de 9 a 13
  let mateo: string; // Clínica médica: lunes a viernes de 9 a 13
  let camilaId: string;
  let tomasId: string;
  let otherPatientId: string;

  async function loginAs(email: string, appName: "portal" | "console") {
    const agent = request.agent(server());
    await agent
      .post("/api/v1/auth/login")
      .send({ email, password: TEST_PASSWORD, app: appName })
      .expect(200);
    return agent;
  }
  type Agent = Awaited<ReturnType<typeof loginAs>>;

  const book = (agent: Agent, practitionerId: string, startsAt: string, extra: object = {}) =>
    agent.post("/api/v1/appointments").send({ practitionerId, startsAt, ...extra });

  beforeEach(async () => {
    app = await createTestApp();
    db = getDb(app);
    await resetDatabase(db);
    await seed(db, TEST_PASSWORD);

    const idOf = async (email: string) =>
      (
        await db
          .select({ id: practitioners.id })
          .from(practitioners)
          .innerJoin(users, eq(users.id, practitioners.userId))
          .where(eq(users.email, email))
      )[0]!.id;
    lucia = await idOf("lucia.ferreyra@example.com");
    mateo = await idOf("mateo.quiroga@example.com");

    const patientByDoc = async (doc: string) =>
      (await db.select().from(patients).where(eq(patients.documentNumber, doc)))[0]!.id;
    camilaId = await patientByDoc("30000001");
    tomasId = await patientByDoc("30000002");

    const other = await createUser(db, { email: "otro.paciente@example.com", role: "patient" });
    const [otherPatient] = await db
      .insert(patients)
      .values({
        userId: other.id,
        fullName: "Otra Persona",
        documentNumber: "30000003",
        birthDate: "1992-02-02",
      })
      .returning({ id: patients.id });
    otherPatientId = otherPatient!.id;
  });
  afterEach(async () => {
    await app.close();
  });

  describe("catálogo y horarios", () => {
    it("el catálogo es público", async () => {
      const specialties = await request(server()).get("/api/v1/specialties").expect(200);
      expect(json<unknown[]>(specialties)).toHaveLength(3);

      const all = await request(server()).get("/api/v1/practitioners").expect(200);
      expect(json<unknown[]>(all)).toHaveLength(3);

      const [cardiology] = json<Array<{ id: string; name: string }>>(specialties).filter(
        (s) => s.name === "Cardiología",
      );
      const filtered = await request(server())
        .get(`/api/v1/practitioners?specialtyId=${cardiology!.id}`)
        .expect(200);
      expect(json<Array<{ fullName: string }>>(filtered)).toEqual([
        expect.objectContaining({ fullName: "Dra. Lucía Ferreyra", specialtyName: "Cardiología" }),
      ]);
    });

    it("los horarios exigen sesión", async () => {
      await request(server()).get(`/api/v1/practitioners/${lucia}/slots`).expect(401);
    });

    it("lista los horarios libres de un día en hora de Buenos Aires", async () => {
      const agent = await loginAs("paciente@example.com", "portal");
      const monday = nextWeekday(1, 2);
      const response = await agent
        .get(`/api/v1/practitioners/${lucia}/slots?from=${monday}&to=${monday}`)
        .expect(200);
      const { slots } = json<SlotsResponse>(response);

      expect(slots).toHaveLength(8); // de 9:00 a 13:00, cada 30 minutos
      expect(slots[0]!.startsAt).toBe(at(monday, "09:00"));
      expect(slots[7]!.endsAt).toBe(at(monday, "13:00"));
    });

    it("no ofrece días fuera de la agenda ni rangos demasiado largos", async () => {
      const agent = await loginAs("paciente@example.com", "portal");
      const tuesday = nextWeekday(2, 2); // Lucía no atiende los martes
      const empty = await agent
        .get(`/api/v1/practitioners/${lucia}/slots?from=${tuesday}&to=${tuesday}`)
        .expect(200);
      expect(json<SlotsResponse>(empty).slots).toEqual([]);

      const from = nextWeekday(1, 1);
      await agent
        .get(`/api/v1/practitioners/${lucia}/slots?from=${from}&to=${addDays(from, 40)}`)
        .expect(400);
      await agent.get(`/api/v1/practitioners/${lucia}/slots?from=21/12/2026`).expect(400);
    });

    it("solo ofrece horarios futuros", async () => {
      const agent = await loginAs("paciente@example.com", "portal");
      const response = await agent.get(`/api/v1/practitioners/${mateo}/slots`).expect(200);
      const { slots } = json<SlotsResponse>(response);
      expect(slots.length).toBeGreaterThan(0);
      expect(slots.every((slot) => new Date(slot.startsAt).getTime() > Date.now())).toBe(true);
    });

    it("un profesional inexistente es un 404", async () => {
      const agent = await loginAs("paciente@example.com", "portal");
      await agent
        .get("/api/v1/practitioners/3f2b8c1e-6d4a-4b7e-9a10-2c5d7e8f9a01/slots")
        .expect(404);
    });
  });

  describe("reservar", () => {
    it("un paciente reserva un horario libre y este deja de estar disponible", async () => {
      const agent = await loginAs("paciente@example.com", "portal");
      const monday = nextWeekday(1, 3);
      const startsAt = at(monday, "09:00");

      const response = await book(agent, lucia, startsAt, { reason: "Control" }).expect(201);
      expect(json<AppointmentView>(response)).toMatchObject({
        patientId: camilaId,
        practitionerName: "Dra. Lucía Ferreyra",
        specialtyName: "Cardiología",
        startsAt,
        status: "confirmed",
        version: 1,
      });

      const slots = await agent
        .get(`/api/v1/practitioners/${lucia}/slots?from=${monday}&to=${monday}`)
        .expect(200);
      expect(json<SlotsResponse>(slots).slots).toHaveLength(7);
      expect(json<SlotsResponse>(slots).slots.map((s) => s.startsAt)).not.toContain(startsAt);
    });

    it("el segundo en pedir el mismo horario recibe un 409", async () => {
      const first = await loginAs("paciente@example.com", "portal");
      const second = await loginAs("otro.paciente@example.com", "portal");
      const startsAt = at(nextWeekday(1, 3), "10:00");

      await book(first, lucia, startsAt).expect(201);
      const response = await book(second, lucia, startsAt).expect(409);
      expect(json<ErrorBody>(response).code).toBe("slot-taken");
    });

    it("con dos pedidos simultáneos por el mismo horario, solo uno gana", async () => {
      const first = await loginAs("paciente@example.com", "portal");
      const second = await loginAs("otro.paciente@example.com", "portal");
      const startsAt = at(nextWeekday(1, 3), "11:00");

      const [a, b] = await Promise.all([
        book(first, lucia, startsAt),
        book(second, lucia, startsAt),
      ]);
      expect([a.status, b.status].sort()).toEqual([201, 409]);

      const rows = await db
        .select()
        .from(appointments)
        .where(eq(appointments.practitionerId, lucia));
      expect(rows).toHaveLength(1);
    });

    it("un paciente no puede tener dos turnos a la vez, ni con distintos profesionales", async () => {
      const agent = await loginAs("paciente@example.com", "portal");
      const startsAt = at(nextWeekday(1, 3), "09:00"); // lunes: atienden Lucía y Mateo

      await book(agent, lucia, startsAt).expect(201);
      const response = await book(agent, mateo, startsAt).expect(409);
      expect(json<ErrorBody>(response).code).toBe("patient-busy");
    });

    it("rechaza horarios que no existen en la agenda", async () => {
      const agent = await loginAs("paciente@example.com", "portal");
      const monday = nextWeekday(1, 3);
      for (const startsAt of [
        at(monday, "09:10"), // no coincide con la grilla de 30 minutos
        at(monday, "14:00"), // fuera del horario de atención
        at(nextWeekday(7, 3), "09:00"), // domingo
        at(nextWeekday(2, 3), "09:00"), // Lucía no atiende los martes
      ]) {
        const response = await book(agent, lucia, startsAt).expect(400);
        expect(json<ErrorBody>(response).code).toBe("invalid-slot");
      }
    });

    it("rechaza turnos en el pasado o más allá de 60 días", async () => {
      const agent = await loginAs("paciente@example.com", "portal");
      for (const startsAt of ["2020-01-06T12:00:00.000Z", at(nextWeekday(1, 70), "09:00")]) {
        const response = await book(agent, lucia, startsAt).expect(400);
        expect(json<ErrorBody>(response).code).toBe("outside-booking-window");
      }
    });

    it("valida el cuerpo y el profesional", async () => {
      const agent = await loginAs("paciente@example.com", "portal");
      await agent.post("/api/v1/appointments").send({ startsAt: "mañana" }).expect(400);
      await book(
        agent,
        "3f2b8c1e-6d4a-4b7e-9a10-2c5d7e8f9a01",
        at(nextWeekday(1, 3), "09:00"),
      ).expect(404);
    });

    it("un paciente no puede reservar a nombre de otro", async () => {
      const agent = await loginAs("paciente@example.com", "portal");
      const startsAt = at(nextWeekday(1, 3), "09:00");
      await book(agent, lucia, startsAt, { patientId: otherPatientId }).expect(403);
      // Indicar su propio id sí es válido.
      await book(agent, lucia, startsAt, { patientId: camilaId }).expect(201);
    });

    it("recepción reserva en nombre de un paciente, y debe indicarlo", async () => {
      const reception = await loginAs("recepcion@example.com", "console");
      const startsAt = at(nextWeekday(1, 3), "09:00");

      await book(reception, lucia, startsAt).expect(400);
      const response = await book(reception, lucia, startsAt, { patientId: tomasId }).expect(201);
      expect(json<AppointmentView>(response).patientName).toBe("Tomás Villalba");
    });

    it("exige sesión y rol con permiso", async () => {
      const startsAt = at(nextWeekday(1, 3), "09:00");
      await request(server())
        .post("/api/v1/appointments")
        .send({ practitionerId: lucia, startsAt })
        .expect(401);

      const practitioner = await loginAs("lucia.ferreyra@example.com", "console");
      await book(practitioner, lucia, startsAt, { patientId: camilaId }).expect(403);
    });
  });

  describe("mis turnos", () => {
    it("cada paciente ve solo los suyos, incluidos los cancelados", async () => {
      const camila = await loginAs("paciente@example.com", "portal");
      const other = await loginAs("otro.paciente@example.com", "portal");
      const monday = nextWeekday(1, 3);

      const created = await book(camila, lucia, at(monday, "09:00")).expect(201);
      await book(camila, lucia, at(monday, "09:30")).expect(201);
      await camila
        .post(`/api/v1/appointments/${json<AppointmentView>(created).id}/cancel`)
        .expect(200);

      const mine = json<AppointmentView[]>(
        await camila.get("/api/v1/appointments/mine").expect(200),
      );
      expect(mine.map((a) => a.status)).toEqual(["cancelled", "confirmed"]);

      expect(json<unknown[]>(await other.get("/api/v1/appointments/mine").expect(200))).toEqual([]);
    });

    it("solo los pacientes tienen esta vista", async () => {
      await request(server()).get("/api/v1/appointments/mine").expect(401);
      const reception = await loginAs("recepcion@example.com", "console");
      await reception.get("/api/v1/appointments/mine").expect(403);
    });
  });

  describe("cancelar", () => {
    /** Inserta un turno que empieza dentro de `hoursAhead` horas, salteando la agenda. */
    async function insertAppointment(
      patientId: string,
      hoursAhead: number,
      practitionerId = lucia,
    ) {
      const startsAt = new Date(Date.now() + hoursAhead * HOUR);
      const [row] = await db
        .insert(appointments)
        .values({
          patientId,
          practitionerId,
          startsAt,
          endsAt: new Date(startsAt.getTime() + HOUR / 2),
        })
        .returning({ id: appointments.id });
      return row!.id;
    }

    it("el paciente cancela con más de 24 h y el horario vuelve a estar libre", async () => {
      const agent = await loginAs("paciente@example.com", "portal");
      const monday = nextWeekday(1, 3);
      const created = await book(agent, lucia, at(monday, "09:00")).expect(201);

      const response = await agent
        .post(`/api/v1/appointments/${json<AppointmentView>(created).id}/cancel`)
        .expect(200);
      expect(json<AppointmentView>(response)).toMatchObject({ status: "cancelled", version: 2 });

      const slots = await agent
        .get(`/api/v1/practitioners/${lucia}/slots?from=${monday}&to=${monday}`)
        .expect(200);
      expect(json<SlotsResponse>(slots).slots).toHaveLength(8);
    });

    it("el paciente no puede cancelar con menos de 24 h: lo decide el servidor", async () => {
      const agent = await loginAs("paciente@example.com", "portal");
      const id = await insertAppointment(camilaId, 10);

      const response = await agent.post(`/api/v1/appointments/${id}/cancel`).expect(409);
      expect(json<ErrorBody>(response)).toMatchObject({ code: "too-late" });

      const [row] = await db.select().from(appointments).where(eq(appointments.id, id));
      expect(row!.status).toBe("confirmed");
    });

    it("con 25 h de anticipación todavía se puede cancelar", async () => {
      const agent = await loginAs("paciente@example.com", "portal");
      const id = await insertAppointment(camilaId, 25);
      await agent.post(`/api/v1/appointments/${id}/cancel`).expect(200);
    });

    it("un paciente no puede cancelar turnos ajenos y no se entera de que existen", async () => {
      const other = await loginAs("otro.paciente@example.com", "portal");
      const id = await insertAppointment(camilaId, 72);
      await other.post(`/api/v1/appointments/${id}/cancel`).expect(404);
      await other
        .post("/api/v1/appointments/3f2b8c1e-6d4a-4b7e-9a10-2c5d7e8f9a01/cancel")
        .expect(404);
      await other.post("/api/v1/appointments/no-es-un-id/cancel").expect(400);
    });

    it("no se cancela dos veces", async () => {
      const agent = await loginAs("paciente@example.com", "portal");
      const id = await insertAppointment(camilaId, 72);
      await agent.post(`/api/v1/appointments/${id}/cancel`).expect(200);
      const again = await agent.post(`/api/v1/appointments/${id}/cancel`).expect(409);
      expect(json<ErrorBody>(again).code).toBe("not-confirmed");
    });

    it("recepción puede cancelar aunque falten menos de 24 h, pero no un turno ya empezado", async () => {
      const reception = await loginAs("recepcion@example.com", "console");
      const soon = await insertAppointment(camilaId, 10);
      await reception.post(`/api/v1/appointments/${soon}/cancel`).expect(200);

      const started = await insertAppointment(tomasId, -1, mateo);
      const response = await reception.post(`/api/v1/appointments/${started}/cancel`).expect(409);
      expect(json<ErrorBody>(response).code).toBe("already-started");
    });

    it("exige sesión y un rol con permiso", async () => {
      const id = await insertAppointment(camilaId, 72);
      await request(server()).post(`/api/v1/appointments/${id}/cancel`).expect(401);
      const practitioner = await loginAs("lucia.ferreyra@example.com", "console");
      await practitioner.post(`/api/v1/appointments/${id}/cancel`).expect(403);
    });
  });

  describe("reprogramar", () => {
    async function bookedMonday(time = "09:00") {
      const patient = await loginAs("paciente@example.com", "portal");
      const monday = nextWeekday(1, 3);
      const created = await book(patient, lucia, at(monday, time)).expect(201);
      return { patient, monday, appointment: json<AppointmentView>(created) };
    }

    it("el paciente NO puede reprogramar su turno", async () => {
      const { patient, monday, appointment } = await bookedMonday();
      await patient
        .post(`/api/v1/appointments/${appointment.id}/reschedule`)
        .send({ startsAt: at(monday, "10:00"), expectedVersion: 1 })
        .expect(403);

      const [row] = await db.select().from(appointments).where(eq(appointments.id, appointment.id));
      expect(row!.startsAt.toISOString()).toBe(appointment.startsAt);
    });

    it("el profesional tampoco puede reprogramar", async () => {
      const { monday, appointment } = await bookedMonday();
      const practitioner = await loginAs("lucia.ferreyra@example.com", "console");
      await practitioner
        .post(`/api/v1/appointments/${appointment.id}/reschedule`)
        .send({ startsAt: at(monday, "10:00"), expectedVersion: 1 })
        .expect(403);
    });

    it("recepción reprograma y sube la versión del turno", async () => {
      const { monday, appointment } = await bookedMonday();
      const reception = await loginAs("recepcion@example.com", "console");

      const response = await reception
        .post(`/api/v1/appointments/${appointment.id}/reschedule`)
        .send({ startsAt: at(monday, "10:00"), expectedVersion: 1 })
        .expect(200);
      expect(json<AppointmentView>(response)).toMatchObject({
        startsAt: at(monday, "10:00"),
        endsAt: at(monday, "10:30"),
        version: 2,
        status: "confirmed",
      });
    });

    it("rechaza una versión vieja: otra persona ya lo había modificado", async () => {
      const { monday, appointment } = await bookedMonday();
      const reception = await loginAs("recepcion@example.com", "console");
      const url = `/api/v1/appointments/${appointment.id}/reschedule`;

      await reception
        .post(url)
        .send({ startsAt: at(monday, "10:00"), expectedVersion: 1 })
        .expect(200);
      const stale = await reception
        .post(url)
        .send({ startsAt: at(monday, "11:00"), expectedVersion: 1 })
        .expect(409);
      expect(json<ErrorBody>(stale).code).toBe("stale-version");
    });

    it("rechaza un horario ocupado y uno que no existe", async () => {
      const { monday, appointment } = await bookedMonday("09:00");
      const other = await loginAs("otro.paciente@example.com", "portal");
      await book(other, lucia, at(monday, "10:00")).expect(201);

      const reception = await loginAs("recepcion@example.com", "console");
      const url = `/api/v1/appointments/${appointment.id}/reschedule`;
      const taken = await reception
        .post(url)
        .send({ startsAt: at(monday, "10:00"), expectedVersion: 1 })
        .expect(409);
      expect(json<ErrorBody>(taken).code).toBe("slot-taken");

      const invalid = await reception
        .post(url)
        .send({ startsAt: at(monday, "09:10"), expectedVersion: 1 })
        .expect(400);
      expect(json<ErrorBody>(invalid).code).toBe("invalid-slot");

      const same = await reception
        .post(url)
        .send({ startsAt: at(monday, "09:00"), expectedVersion: 1 })
        .expect(400);
      expect(json<ErrorBody>(same).code).toBe("same-slot");
    });

    it("no reprograma un turno cancelado", async () => {
      const { patient, monday, appointment } = await bookedMonday();
      await patient.post(`/api/v1/appointments/${appointment.id}/cancel`).expect(200);

      const reception = await loginAs("recepcion@example.com", "console");
      const response = await reception
        .post(`/api/v1/appointments/${appointment.id}/reschedule`)
        .send({ startsAt: at(monday, "10:00"), expectedVersion: 2 })
        .expect(409);
      expect(json<ErrorBody>(response).code).toBe("not-confirmed");
    });
  });

  describe("auditoría", () => {
    it("registra reservas, cancelaciones y reprogramaciones sin el motivo de consulta", async () => {
      const patient = await loginAs("paciente@example.com", "portal");
      const reception = await loginAs("recepcion@example.com", "console");
      const monday = nextWeekday(1, 3);

      const created = await book(patient, lucia, at(monday, "09:00"), {
        reason: "Motivo confidencial de la consulta",
      }).expect(201);
      const id = json<AppointmentView>(created).id;
      await reception
        .post(`/api/v1/appointments/${id}/reschedule`)
        .send({ startsAt: at(monday, "10:00"), expectedVersion: 1 })
        .expect(200);
      await patient.post(`/api/v1/appointments/${id}/cancel`).expect(200);

      const rows = await db.select().from(auditLog);
      const actions = rows.map((row) => row.action);
      expect(actions).toEqual(
        expect.arrayContaining([
          "appointment.book",
          "appointment.reschedule",
          "appointment.cancel",
        ]),
      );
      expect(JSON.stringify(rows)).not.toContain("Motivo confidencial");
    });
  });
});
