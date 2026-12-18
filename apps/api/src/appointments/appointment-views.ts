import { type AppointmentView } from "@fortinero/schemas";
import { eq } from "drizzle-orm";
import type { Database } from "../database/database.module";
import { appointments, patients, practitioners, specialties, users } from "../database/schema";

/** Un turno con los nombres de paciente, profesional y especialidad ya resueltos. */
export function selectAppointmentViews(db: Database) {
  return db
    .select({
      id: appointments.id,
      patientId: appointments.patientId,
      patientName: patients.fullName,
      practitionerId: appointments.practitionerId,
      practitionerName: users.fullName,
      specialtyName: specialties.name,
      startsAt: appointments.startsAt,
      endsAt: appointments.endsAt,
      status: appointments.status,
      reason: appointments.reason,
      version: appointments.version,
    })
    .from(appointments)
    .innerJoin(patients, eq(patients.id, appointments.patientId))
    .innerJoin(practitioners, eq(practitioners.id, appointments.practitionerId))
    .innerJoin(users, eq(users.id, practitioners.userId))
    .innerJoin(specialties, eq(specialties.id, practitioners.specialtyId));
}

type ViewRow = Awaited<ReturnType<typeof selectAppointmentViews>>[number];

export function toAppointmentView(row: ViewRow): AppointmentView {
  return { ...row, startsAt: row.startsAt.toISOString(), endsAt: row.endsAt.toISOString() };
}
