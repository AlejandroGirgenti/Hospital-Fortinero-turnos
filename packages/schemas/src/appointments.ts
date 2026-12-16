import { z } from "zod";

export const APPOINTMENT_STATUSES = [
  "confirmed",
  "present",
  "attended",
  "absent",
  "cancelled",
] as const;

export const appointmentStatusSchema = z.enum(APPOINTMENT_STATUSES);

export type AppointmentStatus = z.infer<typeof appointmentStatusSchema>;

/** El paciente puede cancelar hasta 24 h antes del inicio del turno. */
export const PATIENT_CANCELLATION_WINDOW_HOURS = 24;

const MS_PER_HOUR = 60 * 60 * 1000;

export type CancellationDenialReason = "not-confirmed" | "already-started" | "too-late";

export type CancellationDecision =
  { allowed: true } | { allowed: false; reason: CancellationDenialReason };

export interface CancellationInput {
  status: AppointmentStatus;
  startsAt: Date;
  now: Date;
}

/**
 * Decide si un paciente puede cancelar su turno.
 *
 * El límite es inclusivo: faltando exactamente 24 h todavía se puede cancelar.
 * La API vuelve a evaluar esta regla; la interfaz la usa solo para explicar el motivo.
 */
export function canPatientCancel(
  { status, startsAt, now }: CancellationInput,
  windowHours: number = PATIENT_CANCELLATION_WINDOW_HOURS,
): CancellationDecision {
  if (status !== "confirmed") return { allowed: false, reason: "not-confirmed" };

  const msUntilStart = startsAt.getTime() - now.getTime();
  if (msUntilStart <= 0) return { allowed: false, reason: "already-started" };
  if (msUntilStart < windowHours * MS_PER_HOUR) return { allowed: false, reason: "too-late" };

  return { allowed: true };
}
