import { z } from "zod";
import { appointmentStatusSchema, type AppointmentStatus } from "./appointments";

/** Todos los horarios del hospital se interpretan y se muestran en esta zona. */
export const HOSPITAL_TIME_ZONE = "America/Argentina/Buenos_Aires";

/** Hasta cuántos días hacia adelante se puede reservar un turno. */
export const BOOKING_HORIZON_DAYS = 60;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Un turno se puede reservar solo a futuro y dentro del horizonte de reserva. */
export function isWithinBookingWindow(
  startsAt: Date,
  now: Date,
  horizonDays: number = BOOKING_HORIZON_DAYS,
): boolean {
  const ms = startsAt.getTime() - now.getTime();
  return ms > 0 && ms <= horizonDays * MS_PER_DAY;
}

/** Solo se reprograma un turno que sigue confirmado. */
export function canReschedule(status: AppointmentStatus): boolean {
  return status === "confirmed";
}

/** Códigos estables para que las aplicaciones web expliquen cada rechazo. */
export const APPOINTMENT_ERROR_CODES = [
  "slot-taken",
  "patient-busy",
  "invalid-slot",
  "outside-booking-window",
  "stale-version",
  "not-confirmed",
  "already-started",
  "too-late",
  "same-slot",
] as const;

export type AppointmentErrorCode = (typeof APPOINTMENT_ERROR_CODES)[number];

const isoDateTime = z.iso.datetime({ offset: true });

export const bookAppointmentSchema = z.object({
  practitionerId: z.uuid(),
  /** Inicio del turno; debe coincidir con un horario libre de la agenda. */
  startsAt: isoDateTime,
  /** Solo lo usa recepción, que reserva en nombre de un paciente. */
  patientId: z.uuid().optional(),
  reason: z.string().trim().max(500).optional(),
});

export type BookAppointmentRequest = z.infer<typeof bookAppointmentSchema>;

export const rescheduleAppointmentSchema = z.object({
  startsAt: isoDateTime,
  /** Versión que la persona vio: si el turno cambió mientras tanto, se rechaza (409). */
  expectedVersion: z.number().int().positive(),
});

export type RescheduleAppointmentRequest = z.infer<typeof rescheduleAppointmentSchema>;

export const slotsQuerySchema = z.object({
  /** Fechas locales del hospital, inclusive. Por defecto: hoy y los 14 días siguientes. */
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
});

export type SlotsQuery = z.infer<typeof slotsQuerySchema>;

export const slotSchema = z.object({ startsAt: isoDateTime, endsAt: isoDateTime });

export const slotsResponseSchema = z.object({
  practitionerId: z.uuid(),
  slots: z.array(slotSchema),
});

export type SlotsResponse = z.infer<typeof slotsResponseSchema>;

export const specialtySchema = z.object({ id: z.uuid(), name: z.string() });

export const practitionerSummarySchema = z.object({
  id: z.uuid(),
  fullName: z.string(),
  specialtyId: z.uuid(),
  specialtyName: z.string(),
});

export type PractitionerSummary = z.infer<typeof practitionerSummarySchema>;

export const appointmentViewSchema = z.object({
  id: z.uuid(),
  patientId: z.uuid(),
  patientName: z.string(),
  practitionerId: z.uuid(),
  practitionerName: z.string(),
  specialtyName: z.string(),
  startsAt: isoDateTime,
  endsAt: isoDateTime,
  status: appointmentStatusSchema,
  reason: z.string().nullable(),
  version: z.number().int().positive(),
});

export type AppointmentView = z.infer<typeof appointmentViewSchema>;
