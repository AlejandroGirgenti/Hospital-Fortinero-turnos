import type { AppointmentStatus } from "@fortinero/schemas";

// Datos ficticios hasta que la API de turnos exista (Fase 1).
export interface DemoAppointment {
  id: string;
  specialty: string;
  practitioner: string;
  startsAt: Date;
  status: AppointmentStatus;
}

const HOUR = 60 * 60 * 1000;

/** Un turno con margen para cancelar y otro dentro de las 24 h previas. */
export function createDemoAppointments(now: Date): DemoAppointment[] {
  return [
    {
      id: "demo-1",
      specialty: "Cardiología",
      practitioner: "Dra. Lucía Ferreyra",
      startsAt: new Date(now.getTime() + 72 * HOUR),
      status: "confirmed",
    },
    {
      id: "demo-2",
      specialty: "Clínica médica",
      practitioner: "Dr. Mateo Quiroga",
      startsAt: new Date(now.getTime() + 10 * HOUR),
      status: "confirmed",
    },
  ];
}
