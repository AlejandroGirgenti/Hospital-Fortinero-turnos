import type { SlotsResponse } from "@fortinero/schemas";
import { addDaysToDateKey, hospitalDateKey } from "../../shared/lib/format-date";

type Slot = SlotsResponse["slots"][number];

export interface DayOption {
  /** Día calendario del hospital, `YYYY-MM-DD`. */
  key: string;
  slots: Slot[];
}

/** Cuántos días se ofrecen a partir de hoy. La API acepta hasta 60 (ADR 0007). */
export const DAYS_SHOWN = 14;

/**
 * Arma los días ofrecidos: hoy y los siguientes, con sus horarios libres.
 * Un día sin horarios igual se incluye (vacío) para mostrarlo como "Sin turnos".
 */
export function buildDays(slots: Slot[], now: Date, count: number = DAYS_SHOWN): DayOption[] {
  const today = hospitalDateKey(now);
  const days: DayOption[] = Array.from({ length: count }, (_, index) => ({
    key: addDaysToDateKey(today, index),
    slots: [],
  }));
  const byKey = new Map(days.map((day) => [day.key, day]));
  for (const slot of slots) {
    byKey.get(hospitalDateKey(new Date(slot.startsAt)))?.slots.push(slot);
  }
  for (const day of days) day.slots.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  return days;
}
