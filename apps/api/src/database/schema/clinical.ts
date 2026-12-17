import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  pgTable,
  smallint,
  text,
  time,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { appointmentStatusEnum } from "./enums";
import { users } from "./users";

export const specialties = pgTable("specialties", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
});

export const practitioners = pgTable("practitioners", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "restrict" }),
  specialtyId: uuid("specialty_id")
    .notNull()
    .references(() => specialties.id, { onDelete: "restrict" }),
  /** Matrícula profesional (ficticia en los datos de ejemplo). */
  licenseNumber: text("license_number").notNull().unique(),
});

/**
 * Un paciente puede no tener cuenta: recepción también registra pacientes que
 * sacan turno por teléfono o en persona.
 */
export const patients = pgTable("patients", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .unique()
    .references(() => users.id, { onDelete: "set null" }),
  fullName: text("full_name").notNull(),
  documentNumber: text("document_number").notNull().unique(),
  birthDate: date("birth_date", { mode: "string" }).notNull(),
  phone: text("phone"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Agenda semanal de un profesional. Los horarios libres no se guardan: se calculan
 * a partir de estas reglas, descontando los turnos existentes (ver ADR 0005).
 */
export const practitionerSchedules = pgTable(
  "practitioner_schedules",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    practitionerId: uuid("practitioner_id")
      .notNull()
      .references(() => practitioners.id, { onDelete: "cascade" }),
    /** Día ISO: 1 = lunes … 7 = domingo. */
    weekday: smallint("weekday").notNull(),
    /** Hora local del hospital (America/Argentina/Buenos_Aires), sin zona. */
    startTime: time("start_time").notNull(),
    endTime: time("end_time").notNull(),
    slotMinutes: integer("slot_minutes").notNull().default(30),
  },
  (table) => [
    check("schedules_weekday_range", sql`${table.weekday} between 1 and 7`),
    check("schedules_time_order", sql`${table.endTime} > ${table.startTime}`),
    check("schedules_slot_minutes_range", sql`${table.slotMinutes} between 5 and 120`),
    index("schedules_practitioner_idx").on(table.practitionerId),
  ],
);

/**
 * Turnos. Las restricciones que impiden solapamientos (EXCLUDE con gist) no se pueden
 * expresar en Drizzle: están en la migración SQL `appointment_constraints`.
 * Los horarios se guardan en UTC.
 */
export const appointments = pgTable(
  "appointments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    patientId: uuid("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "restrict" }),
    practitionerId: uuid("practitioner_id")
      .notNull()
      .references(() => practitioners.id, { onDelete: "restrict" }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    status: appointmentStatusEnum("status").notNull().default("confirmed"),
    reason: text("reason"),
    /** Control de concurrencia optimista: se incrementa en cada cambio. */
    version: integer("version").notNull().default(1),
    createdByUserId: uuid("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    cancelledByUserId: uuid("cancelled_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check("appointments_time_order", sql`${table.endsAt} > ${table.startsAt}`),
    index("appointments_practitioner_start_idx").on(table.practitionerId, table.startsAt),
    index("appointments_patient_start_idx").on(table.patientId, table.startsAt),
  ],
);
