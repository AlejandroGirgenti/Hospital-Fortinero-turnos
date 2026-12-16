import { describe, expect, it } from "vitest";
import { formatDateTime, formatTime } from "./format-date";

describe("format-date", () => {
  it("muestra la hora de Buenos Aires aunque el navegador esté en otra zona", () => {
    // 13:30 UTC = 10:30 en Buenos Aires (UTC-3).
    const date = new Date("2026-12-17T13:30:00.000Z");
    expect(formatTime(date)).toBe("10:30");
    expect(formatDateTime(date)).toContain("10:30");
    expect(formatDateTime(date)).toContain("17");
  });
});
