import { addDays, isoWeekday, zonedDateTimeToUtc } from "./time-zone";

export interface ScheduleRule {
  weekday: number;
  /** `HH:MM` o `HH:MM:SS`, hora local del hospital. */
  startTime: string;
  endTime: string;
  slotMinutes: number;
}

export interface Slot {
  startsAt: Date;
  endsAt: Date;
}

const toMinutes = (time: string): number => {
  const [hour, minute] = time.split(":").map(Number) as [number, number];
  return hour * 60 + minute;
};

const toTime = (minutes: number): string =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/**
 * Horarios teóricos de una agenda semanal entre dos fechas locales (inclusive).
 * Cada turno se convierte a UTC por separado, así los cambios de horario no lo desfasan.
 * No descuenta turnos ya reservados ni mira la hora actual: eso lo hace el servicio.
 */
export function generateSlots(
  rules: readonly ScheduleRule[],
  fromDate: string,
  toDate: string,
  timeZone: string,
): Slot[] {
  const slots: Slot[] = [];
  for (let date = fromDate; date <= toDate; date = addDays(date, 1)) {
    const weekday = isoWeekday(date);
    for (const rule of rules) {
      if (rule.weekday !== weekday) continue;
      const end = toMinutes(rule.endTime);
      for (
        let start = toMinutes(rule.startTime);
        start + rule.slotMinutes <= end;
        start += rule.slotMinutes
      ) {
        slots.push({
          startsAt: zonedDateTimeToUtc(date, toTime(start), timeZone),
          endsAt: zonedDateTimeToUtc(date, toTime(start + rule.slotMinutes), timeZone),
        });
      }
    }
  }
  return slots.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
}

/** `true` si el intervalo semiabierto [inicio, fin) de `slot` se pisa con el de `other`. */
export function overlaps(slot: Slot, other: Slot): boolean {
  return slot.startsAt < other.endsAt && other.startsAt < slot.endsAt;
}
