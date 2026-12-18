import {
  Controller,
  Get,
  Inject,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Query,
} from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import {
  HOSPITAL_TIME_ZONE,
  slotsQuerySchema,
  type PractitionerSummary,
  type SlotsQuery,
  type SlotsResponse,
} from "@fortinero/schemas";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { Public, RequirePermission } from "../auth/auth.decorators";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { DB, type Database } from "../database/database.module";
import { practitioners, specialties, users } from "../database/schema";
import { AvailabilityService } from "./availability.service";
import { appointmentError } from "./appointment-errors";
import { addDays, daysBetween, utcToZonedDate } from "./time-zone";
import { HttpStatus } from "@nestjs/common";

const MAX_RANGE_DAYS = 31;
const DEFAULT_RANGE_DAYS = 14;

const practitionersQuerySchema = z.object({ specialtyId: z.uuid().optional() });

/** Catálogo (público) y horarios libres (requieren sesión). */
@ApiTags("catálogo")
@Controller()
export class CatalogController {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly availability: AvailabilityService,
  ) {}

  @Public()
  @Get("specialties")
  listSpecialties(): Promise<Array<{ id: string; name: string }>> {
    return this.db.select().from(specialties).orderBy(asc(specialties.name));
  }

  @Public()
  @Get("practitioners")
  async listPractitioners(
    @Query(new ZodValidationPipe(practitionersQuerySchema))
    query: z.infer<typeof practitionersQuerySchema>,
  ): Promise<PractitionerSummary[]> {
    const rows = await this.db
      .select({
        id: practitioners.id,
        fullName: users.fullName,
        specialtyId: specialties.id,
        specialtyName: specialties.name,
      })
      .from(practitioners)
      .innerJoin(users, eq(users.id, practitioners.userId))
      .innerJoin(specialties, eq(specialties.id, practitioners.specialtyId))
      .where(query.specialtyId ? eq(practitioners.specialtyId, query.specialtyId) : undefined)
      .orderBy(asc(users.fullName));
    return rows;
  }

  @Get("practitioners/:id/slots")
  @RequirePermission("appointment:book")
  async slots(
    @Param("id", ParseUUIDPipe) id: string,
    @Query(new ZodValidationPipe(slotsQuerySchema)) query: SlotsQuery,
  ): Promise<SlotsResponse> {
    if (!(await this.availability.practitionerExists(id))) {
      throw new NotFoundException("Profesional inexistente.");
    }

    const now = new Date();
    const from = query.from ?? utcToZonedDate(now, HOSPITAL_TIME_ZONE);
    const to = query.to ?? addDays(from, DEFAULT_RANGE_DAYS);
    const days = daysBetween(from, to);
    if (days < 0 || days > MAX_RANGE_DAYS) {
      throw appointmentError(
        HttpStatus.BAD_REQUEST,
        "invalid-slot",
        `El rango debe ser de 0 a ${MAX_RANGE_DAYS} días y "to" no puede ser anterior a "from".`,
      );
    }

    const slots = await this.availability.freeSlots(id, from, to, now);
    return {
      practitionerId: id,
      slots: slots.map((slot) => ({
        startsAt: slot.startsAt.toISOString(),
        endsAt: slot.endsAt.toISOString(),
      })),
    };
  }
}
