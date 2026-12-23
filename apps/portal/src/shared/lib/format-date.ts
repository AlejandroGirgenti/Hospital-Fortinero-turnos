/** Todos los horarios del hospital se muestran en hora de Buenos Aires. */
export const HOSPITAL_TIME_ZONE = "America/Argentina/Buenos_Aires";

const dateTime = new Intl.DateTimeFormat("es-AR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: HOSPITAL_TIME_ZONE,
});

const time = new Intl.DateTimeFormat("es-AR", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: HOSPITAL_TIME_ZONE,
});

/** Por ejemplo: `jueves, 17 de diciembre, 10:30`. */
export function formatDateTime(date: Date): string {
  return dateTime.format(date);
}

/** Por ejemplo: `10:30`. */
export function formatTime(date: Date): string {
  return time.format(date);
}

const dateKey = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: HOSPITAL_TIME_ZONE,
});

/**
 * Día calendario del hospital (`2026-12-30`) en que cae un instante. Los turnos llegan
 * en UTC: un horario de las 22:00 en Buenos Aires ya es "mañana" en UTC, por eso
 * los días se agrupan siempre con esta función y nunca con `toISOString().slice(0, 10)`.
 */
export function hospitalDateKey(date: Date): string {
  return dateKey.format(date);
}

/** Suma días a un día calendario `YYYY-MM-DD` (sin horario de verano que moleste: se usa el mediodía UTC). */
export function addDaysToDateKey(key: string, days: number): string {
  const date = new Date(`${key}T12:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

const shortWeekday = new Intl.DateTimeFormat("es-AR", { weekday: "short", timeZone: "UTC" });
const longDay = new Intl.DateTimeFormat("es-AR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Por ejemplo: `{ weekday: "Mié", day: 30 }` para `2026-12-30`. */
export function dateKeyParts(key: string): { weekday: string; day: number } {
  const date = new Date(`${key}T12:00:00.000Z`);
  return { weekday: capitalize(shortWeekday.format(date)), day: date.getUTCDate() };
}

/** Por ejemplo: `miércoles, 30 de diciembre`. */
export function formatDateKey(key: string): string {
  return longDay.format(new Date(`${key}T12:00:00.000Z`));
}
