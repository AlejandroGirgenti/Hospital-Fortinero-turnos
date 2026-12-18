import { describe, expect, it } from "vitest";
import {
  PATIENT_CANCELLATION_WINDOW_HOURS,
  ROLES,
  APPOINTMENT_ERROR_CODES,
  BOOKING_HORIZON_DAYS,
  bookAppointmentSchema,
  canReschedule,
  isWithinBookingWindow,
  rescheduleAppointmentSchema,
  slotsQuerySchema,
  canUseApp,
  can,
  canPatientCancel,
  loginSchema,
  policiesSchema,
} from "./index";

const HOUR = 60 * 60 * 1000;
const now = new Date("2026-12-15T12:00:00.000Z");
const at = (offsetMs: number) => new Date(now.getTime() + offsetMs);

describe("canPatientCancel", () => {
  it("permite cancelar con más de 24 h de anticipación", () => {
    const result = canPatientCancel({ status: "confirmed", startsAt: at(48 * HOUR), now });
    expect(result).toEqual({ allowed: true });
  });

  it("permite cancelar faltando exactamente 24 h (límite inclusivo)", () => {
    const result = canPatientCancel({ status: "confirmed", startsAt: at(24 * HOUR), now });
    expect(result).toEqual({ allowed: true });
  });

  it("rechaza con 24 h menos 1 ms", () => {
    const result = canPatientCancel({ status: "confirmed", startsAt: at(24 * HOUR - 1), now });
    expect(result).toEqual({ allowed: false, reason: "too-late" });
  });

  it("rechaza un turno que ya comenzó", () => {
    expect(canPatientCancel({ status: "confirmed", startsAt: at(0), now })).toEqual({
      allowed: false,
      reason: "already-started",
    });
    expect(canPatientCancel({ status: "confirmed", startsAt: at(-HOUR), now })).toEqual({
      allowed: false,
      reason: "already-started",
    });
  });

  it.each(["present", "attended", "absent", "cancelled"] as const)(
    "rechaza un turno en estado %s",
    (status) => {
      const result = canPatientCancel({ status, startsAt: at(72 * HOUR), now });
      expect(result).toEqual({ allowed: false, reason: "not-confirmed" });
    },
  );

  it("usa una ventana distinta si se la indica", () => {
    const input = { status: "confirmed", startsAt: at(5 * HOUR), now } as const;
    expect(canPatientCancel(input, 4).allowed).toBe(true);
    expect(canPatientCancel(input, 6).allowed).toBe(false);
  });

  it("la ventana por defecto es de 24 horas", () => {
    expect(PATIENT_CANCELLATION_WINDOW_HOURS).toBe(24);
  });
});

describe("permisos por rol", () => {
  it("el paciente no puede reprogramar", () => {
    expect(can("patient", "appointment:reschedule")).toBe(false);
  });

  it("solo recepción puede reprogramar", () => {
    const allowed = ROLES.filter((role) => can(role, "appointment:reschedule"));
    expect(allowed).toEqual(["receptionist"]);
  });

  it("el profesional no reprograma pero sí marca asistencia", () => {
    expect(can("practitioner", "appointment:reschedule")).toBe(false);
    expect(can("practitioner", "appointment:mark-status")).toBe(true);
  });

  it("el paciente puede reservar y cancelar", () => {
    expect(can("patient", "appointment:book")).toBe(true);
    expect(can("patient", "appointment:cancel")).toBe(true);
  });

  it("solo administración gestiona catálogo, roles y auditoría", () => {
    for (const permission of ["catalog:manage", "user:manage-roles", "audit:view"] as const) {
      expect(ROLES.filter((role) => can(role, permission))).toEqual(["admin"]);
    }
  });
});

describe("acceso por aplicación", () => {
  it("el portal es solo para pacientes", () => {
    expect(ROLES.filter((role) => canUseApp(role, "portal"))).toEqual(["patient"]);
  });

  it("la consola es solo para el personal", () => {
    expect(ROLES.filter((role) => canUseApp(role, "console"))).toEqual([
      "practitioner",
      "receptionist",
      "admin",
    ]);
  });
});

describe("esquemas de solicitudes", () => {
  it("valida un inicio de sesión", () => {
    const ok = { email: "ana@example.com", password: "x", app: "portal" };
    expect(loginSchema.safeParse(ok).success).toBe(true);
    expect(loginSchema.safeParse({ ...ok, email: "no-es-correo" }).success).toBe(false);
    expect(loginSchema.safeParse({ ...ok, password: "" }).success).toBe(false);
    expect(loginSchema.safeParse({ ...ok, app: "otra" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: ok.email, password: "x" }).success).toBe(false);
  });

  it("valida una reserva", () => {
    const practitionerId = "3f2b8c1e-6d4a-4b7e-9a10-2c5d7e8f9a01";
    const startsAt = "2026-12-21T12:00:00.000Z";
    expect(bookAppointmentSchema.safeParse({ practitionerId, startsAt }).success).toBe(true);
    expect(
      bookAppointmentSchema.safeParse({ practitionerId, startsAt: "2026-12-21T09:00:00-03:00" })
        .success,
    ).toBe(true);
    expect(bookAppointmentSchema.safeParse({ practitionerId: "123", startsAt }).success).toBe(
      false,
    );
    expect(bookAppointmentSchema.safeParse({ practitionerId, startsAt: "mañana" }).success).toBe(
      false,
    );
    expect(
      bookAppointmentSchema.safeParse({ practitionerId, startsAt, reason: "x".repeat(501) })
        .success,
    ).toBe(false);
  });

  it("valida una reprogramación", () => {
    const startsAt = "2026-12-21T12:00:00.000Z";
    expect(rescheduleAppointmentSchema.safeParse({ startsAt, expectedVersion: 1 }).success).toBe(
      true,
    );
    expect(rescheduleAppointmentSchema.safeParse({ startsAt, expectedVersion: 0 }).success).toBe(
      false,
    );
    expect(rescheduleAppointmentSchema.safeParse({ startsAt }).success).toBe(false);
  });

  it("valida las fechas de la consulta de horarios", () => {
    expect(slotsQuerySchema.safeParse({}).success).toBe(true);
    expect(slotsQuerySchema.safeParse({ from: "2026-12-21", to: "2026-12-28" }).success).toBe(true);
    expect(slotsQuerySchema.safeParse({ from: "21/12/2026" }).success).toBe(false);
  });

  it("valida las políticas", () => {
    expect(policiesSchema.safeParse({ patientCancellationWindowHours: 24 }).success).toBe(true);
    expect(policiesSchema.safeParse({ patientCancellationWindowHours: 0 }).success).toBe(false);
  });
});

describe("ventana de reserva", () => {
  const day = 24 * HOUR;

  it("no se puede reservar en el pasado ni en este mismo instante", () => {
    expect(isWithinBookingWindow(at(-HOUR), now)).toBe(false);
    expect(isWithinBookingWindow(at(0), now)).toBe(false);
    expect(isWithinBookingWindow(at(1), now)).toBe(true);
  });

  it("el horizonte de 60 días es inclusivo", () => {
    expect(BOOKING_HORIZON_DAYS).toBe(60);
    expect(isWithinBookingWindow(at(60 * day), now)).toBe(true);
    expect(isWithinBookingWindow(at(60 * day + 1), now)).toBe(false);
  });
});

describe("reprogramación", () => {
  it("solo se reprograma un turno confirmado", () => {
    expect(canReschedule("confirmed")).toBe(true);
    for (const status of ["present", "attended", "absent", "cancelled"] as const) {
      expect(canReschedule(status)).toBe(false);
    }
  });

  it("los códigos de error no se repiten", () => {
    expect(new Set(APPOINTMENT_ERROR_CODES).size).toBe(APPOINTMENT_ERROR_CODES.length);
  });
});
