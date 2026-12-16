import type { AppointmentStatus } from "@fortinero/schemas";

/** Acciones del profesional sobre un turno y los estados desde los que son válidas. */
export const AGENDA_ACTIONS = [
  { label: "Marcar presente", from: "confirmed", to: "present" },
  { label: "Marcar atendido", from: "present", to: "attended" },
  { label: "Marcar ausente", from: "confirmed", to: "absent" },
] as const satisfies ReadonlyArray<{
  label: string;
  from: AppointmentStatus;
  to: AppointmentStatus;
}>;
