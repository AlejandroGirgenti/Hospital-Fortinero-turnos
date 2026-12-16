import type { AppointmentStatus } from "@fortinero/schemas";

// Datos ficticios hasta que la API de agendas exista (Fase 2).
export interface AgendaRow {
  id: string;
  time: string;
  patient: string;
  reason: string;
  status: AppointmentStatus;
}

export const DEMO_AGENDA: AgendaRow[] = [
  { id: "a1", time: "09:00", patient: "Camila Rosales", reason: "Control", status: "attended" },
  { id: "a2", time: "09:30", patient: "Tomás Villalba", reason: "Consulta", status: "present" },
  { id: "a3", time: "10:00", patient: "Irene Maidana", reason: "Control", status: "confirmed" },
  { id: "a4", time: "10:30", patient: "Bruno Echeverría", reason: "Consulta", status: "confirmed" },
];
