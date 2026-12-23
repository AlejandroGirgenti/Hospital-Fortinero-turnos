import type { AppointmentView, SessionUser } from "@fortinero/schemas";

export const PATIENT: SessionUser = {
  id: "0b1f6a3e-5d0e-4c7e-9a52-0a0a0a0a0a01",
  email: "paciente@example.com",
  fullName: "Camila Rosales",
  role: "patient",
};

export const SPECIALTY_ID = "11111111-1111-4111-8111-111111111111";
export const PRACTITIONER_ID = "22222222-2222-4222-8222-222222222222";

export function appointmentView(overrides: Partial<AppointmentView> = {}): AppointmentView {
  return {
    id: "33333333-3333-4333-8333-333333333333",
    patientId: "44444444-4444-4444-8444-444444444444",
    patientName: "Camila Rosales",
    practitionerId: PRACTITIONER_ID,
    practitionerName: "Dra. Lucía Ferreyra",
    specialtyName: "Cardiología",
    startsAt: "2026-12-30T12:00:00.000Z",
    endsAt: "2026-12-30T12:30:00.000Z",
    status: "confirmed",
    reason: null,
    version: 1,
    ...overrides,
  };
}
