import {
  ForbiddenException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import {
  PATIENT_CANCELLATION_WINDOW_HOURS,
  canPatientCancel,
  canReschedule,
  isWithinBookingWindow,
  type AppointmentErrorCode,
  type AppointmentView,
  type BookAppointmentRequest,
  type RescheduleAppointmentRequest,
} from "@fortinero/schemas";
import { and, asc, eq, sql } from "drizzle-orm";
import { AuditService } from "../audit/audit.service";
import type { AuthUser } from "../auth/auth.types";
import { DB, type Database } from "../database/database.module";
import { EXCLUSION_VIOLATION, getPgError } from "../database/pg-errors";
import { appointments, patients } from "../database/schema";
import { appointmentError } from "./appointment-errors";
import { selectAppointmentViews, toAppointmentView } from "./appointment-views";
import { AvailabilityService } from "./availability.service";

const PATIENT_OVERLAP_CONSTRAINT = "appointments_no_patient_overlap";

@Injectable()
export class AppointmentsService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly availability: AvailabilityService,
    private readonly audit: AuditService,
  ) {}

  async book(
    actor: AuthUser,
    input: BookAppointmentRequest,
    now: Date = new Date(),
  ): Promise<AppointmentView> {
    const patientId = await this.resolvePatientForBooking(actor, input.patientId);
    const startsAt = new Date(input.startsAt);

    if (!isWithinBookingWindow(startsAt, now)) {
      throw appointmentError(HttpStatus.BAD_REQUEST, "outside-booking-window");
    }
    if (!(await this.availability.practitionerExists(input.practitionerId))) {
      throw new NotFoundException("Profesional inexistente.");
    }
    const slot = await this.availability.scheduledSlotAt(input.practitionerId, startsAt);
    if (!slot) throw appointmentError(HttpStatus.BAD_REQUEST, "invalid-slot");

    // Que el horario esté libre lo garantiza la base de datos (restricción EXCLUDE):
    // si dos personas piden el mismo horario a la vez, la segunda recibe un 409.
    const created = await this.db
      .insert(appointments)
      .values({
        patientId,
        practitionerId: input.practitionerId,
        startsAt: slot.startsAt,
        endsAt: slot.endsAt,
        reason: input.reason ?? null,
        createdByUserId: actor.id,
      })
      .returning({ id: appointments.id })
      .catch((error: unknown) => this.rethrowConflict(error));

    const id = created[0]!.id;
    await this.audit.record({
      actorUserId: actor.id,
      action: "appointment.book",
      entity: "appointment",
      entityId: id,
      metadata: { practitionerId: input.practitionerId, startsAt: slot.startsAt.toISOString() },
    });
    return this.getView(id);
  }

  async listMine(actor: AuthUser): Promise<AppointmentView[]> {
    const patientId = await this.patientIdForUser(actor.id);
    const rows = await selectAppointmentViews(this.db)
      .where(eq(appointments.patientId, patientId))
      .orderBy(asc(appointments.startsAt));
    return rows.map(toAppointmentView);
  }

  /**
   * El paciente cancela solo sus turnos y hasta 24 h antes; recepción puede cancelar
   * cualquier turno confirmado que no haya empezado. La regla es la misma que usan
   * las pantallas (`canPatientCancel`), pero acá es la que manda.
   */
  async cancel(actor: AuthUser, id: string, now: Date = new Date()): Promise<AppointmentView> {
    const row = await this.findOwned(actor, id);

    const windowHours = actor.role === "patient" ? PATIENT_CANCELLATION_WINDOW_HOURS : 0;
    const decision = canPatientCancel(
      { status: row.status, startsAt: row.startsAt, now },
      windowHours,
    );
    if (!decision.allowed) {
      throw appointmentError(HttpStatus.CONFLICT, decision.reason);
    }

    // El `where` repite la condición: si otra solicitud cambió el turno entre medio, no se pisa.
    const updated = await this.db
      .update(appointments)
      .set({
        status: "cancelled",
        cancelledAt: now,
        cancelledByUserId: actor.id,
        version: sql`${appointments.version} + 1`,
        updatedAt: now,
      })
      .where(and(eq(appointments.id, id), eq(appointments.status, "confirmed")))
      .returning({ id: appointments.id });
    if (updated.length === 0) throw appointmentError(HttpStatus.CONFLICT, "not-confirmed");

    await this.audit.record({
      actorUserId: actor.id,
      action: "appointment.cancel",
      entity: "appointment",
      entityId: id,
    });
    return this.getView(id);
  }

  /** Solo recepción (lo exige el permiso en el controlador). El paciente nunca reprograma. */
  async reschedule(
    actor: AuthUser,
    id: string,
    input: RescheduleAppointmentRequest,
    now: Date = new Date(),
  ): Promise<AppointmentView> {
    const [row] = await this.db.select().from(appointments).where(eq(appointments.id, id)).limit(1);
    if (!row) throw new NotFoundException("Turno inexistente.");

    if (!canReschedule(row.status)) throw appointmentError(HttpStatus.CONFLICT, "not-confirmed");
    if (row.startsAt <= now) throw appointmentError(HttpStatus.CONFLICT, "already-started");
    if (row.version !== input.expectedVersion) {
      throw appointmentError(HttpStatus.CONFLICT, "stale-version");
    }

    const startsAt = new Date(input.startsAt);
    if (startsAt.getTime() === row.startsAt.getTime()) {
      throw appointmentError(HttpStatus.BAD_REQUEST, "same-slot");
    }
    if (!isWithinBookingWindow(startsAt, now)) {
      throw appointmentError(HttpStatus.BAD_REQUEST, "outside-booking-window");
    }
    const slot = await this.availability.scheduledSlotAt(row.practitionerId, startsAt);
    if (!slot) throw appointmentError(HttpStatus.BAD_REQUEST, "invalid-slot");

    // Control de concurrencia optimista: solo actualiza si nadie lo cambió desde que se lo leyó.
    const updated = await this.db
      .update(appointments)
      .set({
        startsAt: slot.startsAt,
        endsAt: slot.endsAt,
        version: sql`${appointments.version} + 1`,
        updatedAt: now,
      })
      .where(
        and(
          eq(appointments.id, id),
          eq(appointments.version, input.expectedVersion),
          eq(appointments.status, "confirmed"),
        ),
      )
      .returning({ id: appointments.id })
      .catch((error: unknown) => this.rethrowConflict(error));
    if (updated.length === 0) throw appointmentError(HttpStatus.CONFLICT, "stale-version");

    await this.audit.record({
      actorUserId: actor.id,
      action: "appointment.reschedule",
      entity: "appointment",
      entityId: id,
      metadata: { from: row.startsAt.toISOString(), to: slot.startsAt.toISOString() },
    });
    return this.getView(id);
  }

  private async getView(id: string): Promise<AppointmentView> {
    const [row] = await selectAppointmentViews(this.db).where(eq(appointments.id, id)).limit(1);
    return toAppointmentView(row!);
  }

  /** Un paciente reserva para sí; recepción lo hace en nombre de un paciente indicado. */
  private async resolvePatientForBooking(actor: AuthUser, requested?: string): Promise<string> {
    if (actor.role === "patient") {
      const own = await this.patientIdForUser(actor.id);
      if (requested && requested !== own) {
        throw new ForbiddenException("Solo podés reservar turnos para vos.");
      }
      return own;
    }
    if (!requested) throw new BadRequestException("Indicá el paciente.");
    const found = await this.db
      .select({ id: patients.id })
      .from(patients)
      .where(eq(patients.id, requested))
      .limit(1);
    if (found.length === 0) throw new NotFoundException("Paciente inexistente.");
    return requested;
  }

  private async patientIdForUser(userId: string): Promise<string> {
    const [patient] = await this.db
      .select({ id: patients.id })
      .from(patients)
      .where(eq(patients.userId, userId))
      .limit(1);
    if (!patient) throw new ForbiddenException("Tu cuenta no tiene un paciente asociado.");
    return patient.id;
  }

  /**
   * Busca un turno. Un paciente solo ve los suyos: si es de otra persona responde
   * "inexistente", igual que si no existiera, para no revelar qué turnos hay.
   */
  private async findOwned(actor: AuthUser, id: string) {
    const [row] = await this.db.select().from(appointments).where(eq(appointments.id, id)).limit(1);
    if (!row) throw new NotFoundException("Turno inexistente.");
    if (actor.role === "patient" && row.patientId !== (await this.patientIdForUser(actor.id))) {
      throw new NotFoundException("Turno inexistente.");
    }
    return row;
  }

  /** Traduce la violación de la restricción de solapamiento a un 409 con código. */
  private rethrowConflict(error: unknown): never {
    const pg = getPgError(error);
    if (pg.code === EXCLUSION_VIOLATION) {
      const code: AppointmentErrorCode =
        pg.constraint === PATIENT_OVERLAP_CONSTRAINT ? "patient-busy" : "slot-taken";
      throw appointmentError(HttpStatus.CONFLICT, code);
    }
    throw error;
  }
}
