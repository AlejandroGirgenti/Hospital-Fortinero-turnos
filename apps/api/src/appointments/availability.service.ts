import { Inject, Injectable } from "@nestjs/common";
import { HOSPITAL_TIME_ZONE, isWithinBookingWindow } from "@fortinero/schemas";
import { and, eq, gt, lt, ne } from "drizzle-orm";
import { DB, type Database } from "../database/database.module";
import { appointments, practitionerSchedules, practitioners } from "../database/schema";
import { generateSlots, overlaps, type ScheduleRule, type Slot } from "./slots";
import { utcToZonedDate } from "./time-zone";

@Injectable()
export class AvailabilityService {
  constructor(@Inject(DB) private readonly db: Database) {}

  async practitionerExists(practitionerId: string): Promise<boolean> {
    const rows = await this.db
      .select({ id: practitioners.id })
      .from(practitioners)
      .where(eq(practitioners.id, practitionerId))
      .limit(1);
    return rows.length > 0;
  }

  private loadRules(practitionerId: string): Promise<ScheduleRule[]> {
    return this.db
      .select({
        weekday: practitionerSchedules.weekday,
        startTime: practitionerSchedules.startTime,
        endTime: practitionerSchedules.endTime,
        slotMinutes: practitionerSchedules.slotMinutes,
      })
      .from(practitionerSchedules)
      .where(eq(practitionerSchedules.practitionerId, practitionerId));
  }

  /**
   * Horarios libres entre dos fechas locales (inclusive): los de la agenda semanal,
   * a futuro, dentro del horizonte de reserva y sin turnos activos encima.
   */
  async freeSlots(
    practitionerId: string,
    fromDate: string,
    toDate: string,
    now: Date,
  ): Promise<Slot[]> {
    const theoretical = generateSlots(
      await this.loadRules(practitionerId),
      fromDate,
      toDate,
      HOSPITAL_TIME_ZONE,
    );
    const first = theoretical[0];
    const last = theoretical.at(-1);
    if (!first || !last) return [];

    const busy = await this.db
      .select({ startsAt: appointments.startsAt, endsAt: appointments.endsAt })
      .from(appointments)
      .where(
        and(
          eq(appointments.practitionerId, practitionerId),
          ne(appointments.status, "cancelled"),
          lt(appointments.startsAt, last.endsAt),
          gt(appointments.endsAt, first.startsAt),
        ),
      );

    return theoretical.filter(
      (slot) => isWithinBookingWindow(slot.startsAt, now) && !busy.some((b) => overlaps(slot, b)),
    );
  }

  /**
   * El turno de la agenda que empieza exactamente en `startsAt`, o `null` si ese
   * horario no existe (otro día, fuera de horario o desalineado con la duración).
   * No mira si está libre: de eso se encarga la restricción de la base de datos.
   */
  async scheduledSlotAt(practitionerId: string, startsAt: Date): Promise<Slot | null> {
    const date = utcToZonedDate(startsAt, HOSPITAL_TIME_ZONE);
    const slots = generateSlots(
      await this.loadRules(practitionerId),
      date,
      date,
      HOSPITAL_TIME_ZONE,
    );
    return slots.find((slot) => slot.startsAt.getTime() === startsAt.getTime()) ?? null;
  }
}
