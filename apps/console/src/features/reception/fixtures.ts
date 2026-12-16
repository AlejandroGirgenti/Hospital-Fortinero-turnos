import type { AppointmentStatus } from "@fortinero/schemas";

// Datos ficticios hasta que la API de turnos exista (Fase 2).
export interface ReceptionRow {
  id: string;
  when: string;
  patient: string;
  practitioner: string;
  status: AppointmentStatus;
}

export const DEMO_RECEPTION: ReceptionRow[] = [
  {
    id: "r1",
    when: "Mié 16/12, 09:00",
    patient: "Camila Rosales",
    practitioner: "Dra. Ferreyra",
    status: "confirmed",
  },
  {
    id: "r2",
    when: "Mié 16/12, 10:30",
    patient: "Bruno Echeverría",
    practitioner: "Dr. Quiroga",
    status: "confirmed",
  },
  {
    id: "r3",
    when: "Jue 17/12, 11:00",
    patient: "Irene Maidana",
    practitioner: "Dra. Ferreyra",
    status: "cancelled",
  },
];
