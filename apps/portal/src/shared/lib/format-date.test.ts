import { describe, expect, it } from "vitest";
import {
  addDaysToDateKey,
  dateKeyParts,
  formatDateKey,
  formatDateTime,
  formatTime,
  hospitalDateKey,
} from "./format-date";

describe("format-date", () => {
  it("muestra la hora de Buenos Aires aunque el navegador esté en otra zona", () => {
    // 13:30 UTC = 10:30 en Buenos Aires (UTC-3).
    const date = new Date("2026-12-17T13:30:00.000Z");
    expect(formatTime(date)).toBe("10:30");
    expect(formatDateTime(date)).toContain("10:30");
    expect(formatDateTime(date)).toContain("17");
  });

  it("agrupa por el día del hospital, no por el día UTC", () => {
    // 01:00 UTC del 31 es todavía el 30 a las 22:00 en Buenos Aires.
    expect(hospitalDateKey(new Date("2026-12-31T01:00:00.000Z"))).toBe("2026-12-30");
    expect(hospitalDateKey(new Date("2026-12-31T03:00:00.000Z"))).toBe("2026-12-31");
  });

  it("suma días cruzando fin de mes y de año", () => {
    expect(addDaysToDateKey("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDaysToDateKey("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("da el día de la semana y el número de un día calendario", () => {
    expect(dateKeyParts("2026-12-30")).toEqual({ weekday: "Mié", day: 30 });
    expect(formatDateKey("2026-12-30")).toBe("miércoles, 30 de diciembre");
  });
});
