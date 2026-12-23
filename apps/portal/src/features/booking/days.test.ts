import { describe, expect, it } from "vitest";
import { buildDays } from "./days";

const slot = (startsAt: string) => ({ startsAt, endsAt: startsAt });

describe("buildDays", () => {
  const now = new Date("2026-12-18T15:00:00.000Z"); // 12:00 del 18 en Buenos Aires

  it("devuelve hoy y los días siguientes, aunque no tengan horarios", () => {
    const days = buildDays([], now, 3);
    expect(days.map((day) => day.key)).toEqual(["2026-12-18", "2026-12-19", "2026-12-20"]);
    expect(days.every((day) => day.slots.length === 0)).toBe(true);
  });

  it("agrupa y ordena los horarios por día del hospital", () => {
    const days = buildDays(
      [
        slot("2026-12-21T12:30:00.000Z"),
        slot("2026-12-21T12:00:00.000Z"),
        // 01:00 UTC del 20 son las 22:00 del 19 en Buenos Aires.
        slot("2026-12-20T01:00:00.000Z"),
      ],
      now,
      5,
    );
    expect(days.find((day) => day.key === "2026-12-19")?.slots).toHaveLength(1);
    expect(days.find((day) => day.key === "2026-12-20")?.slots).toHaveLength(0);
    expect(days.find((day) => day.key === "2026-12-21")?.slots.map((s) => s.startsAt)).toEqual([
      "2026-12-21T12:00:00.000Z",
      "2026-12-21T12:30:00.000Z",
    ]);
  });

  it("ignora horarios fuera del rango mostrado", () => {
    const days = buildDays([slot("2027-03-01T12:00:00.000Z")], now, 3);
    expect(days.flatMap((day) => day.slots)).toHaveLength(0);
  });
});
