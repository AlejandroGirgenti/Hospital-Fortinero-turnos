import { describe, expect, it } from "vitest";
import { generateSlots, overlaps } from "./slots";
import { addDays, daysBetween, isoWeekday, utcToZonedDate, zonedDateTimeToUtc } from "./time-zone";

const BA = "America/Argentina/Buenos_Aires";

describe("zonas horarias", () => {
  it("convierte hora de Buenos Aires (UTC-3) a UTC", () => {
    expect(zonedDateTimeToUtc("2026-12-21", "09:00", BA).toISOString()).toBe(
      "2026-12-21T12:00:00.000Z",
    );
    expect(zonedDateTimeToUtc("2026-12-21", "22:30", BA).toISOString()).toBe(
      "2026-12-22T01:30:00.000Z",
    );
  });

  it("respeta el horario de verano de otras zonas (el cálculo no supone un desfase fijo)", () => {
    const ny = "America/New_York";
    expect(zonedDateTimeToUtc("2026-07-01", "09:00", ny).toISOString()).toBe(
      "2026-07-01T13:00:00.000Z",
    );
    expect(zonedDateTimeToUtc("2026-01-15", "09:00", ny).toISOString()).toBe(
      "2026-01-15T14:00:00.000Z",
    );
    // Primer día con horario de verano (cambio a las 2:00): las 9:00 ya son UTC-4.
    expect(zonedDateTimeToUtc("2026-03-08", "09:00", ny).toISOString()).toBe(
      "2026-03-08T13:00:00.000Z",
    );
  });

  it("obtiene la fecha local de un instante, incluso cerca de la medianoche", () => {
    // 01:30 UTC del 22 es todavía el 21 en Buenos Aires.
    expect(utcToZonedDate(new Date("2026-12-22T01:30:00.000Z"), BA)).toBe("2026-12-21");
    expect(utcToZonedDate(new Date("2026-12-22T03:00:00.000Z"), BA)).toBe("2026-12-22");
  });

  it("calcula días de la semana ISO y desplazamientos de fechas", () => {
    expect(isoWeekday("2026-12-21")).toBe(1); // lunes
    expect(isoWeekday("2026-12-27")).toBe(7); // domingo
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(daysBetween("2026-12-21", "2027-01-04")).toBe(14);
  });
});

describe("generateSlots", () => {
  const rules = [{ weekday: 1, startTime: "09:00:00", endTime: "11:00:00", slotMinutes: 30 }];

  it("genera los turnos del día en UTC, ordenados", () => {
    const slots = generateSlots(rules, "2026-12-21", "2026-12-21", BA);
    expect(slots.map((slot) => slot.startsAt.toISOString())).toEqual([
      "2026-12-21T12:00:00.000Z",
      "2026-12-21T12:30:00.000Z",
      "2026-12-21T13:00:00.000Z",
      "2026-12-21T13:30:00.000Z",
    ]);
    expect(slots[3]!.endsAt.toISOString()).toBe("2026-12-21T14:00:00.000Z");
  });

  it("solo incluye los días de la semana de la agenda", () => {
    // 21 (lunes) y 28 (lunes) dentro de dos semanas; el resto no.
    const slots = generateSlots(rules, "2026-12-21", "2027-01-03", BA);
    expect(slots).toHaveLength(8);
  });

  it("no genera un turno que no entra completo en el horario", () => {
    const odd = [{ weekday: 1, startTime: "09:00", endTime: "10:00", slotMinutes: 45 }];
    expect(generateSlots(odd, "2026-12-21", "2026-12-21", BA)).toHaveLength(1);
  });

  it("devuelve vacío si el rango no incluye ningún día de la agenda", () => {
    expect(generateSlots(rules, "2026-12-22", "2026-12-26", BA)).toEqual([]);
  });
});

describe("overlaps", () => {
  const slot = (a: string, b: string) => ({ startsAt: new Date(a), endsAt: new Date(b) });
  const base = slot("2026-12-21T12:00:00Z", "2026-12-21T12:30:00Z");

  it("detecta solapamiento y trata el rango como semiabierto", () => {
    expect(overlaps(base, slot("2026-12-21T12:15:00Z", "2026-12-21T12:45:00Z"))).toBe(true);
    expect(overlaps(base, slot("2026-12-21T12:30:00Z", "2026-12-21T13:00:00Z"))).toBe(false);
    expect(overlaps(base, slot("2026-12-21T11:30:00Z", "2026-12-21T12:00:00Z"))).toBe(false);
  });
});
