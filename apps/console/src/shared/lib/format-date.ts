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
