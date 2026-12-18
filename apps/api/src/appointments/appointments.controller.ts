import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import {
  bookAppointmentSchema,
  rescheduleAppointmentSchema,
  type AppointmentView,
  type BookAppointmentRequest,
  type RescheduleAppointmentRequest,
} from "@fortinero/schemas";
import { CurrentUser, RequirePermission } from "../auth/auth.decorators";
import type { AuthUser } from "../auth/auth.types";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { AppointmentsService } from "./appointments.service";

@ApiTags("turnos")
@Controller("appointments")
export class AppointmentsController {
  constructor(private readonly appointments: AppointmentsService) {}

  @Post()
  @RequirePermission("appointment:book")
  book(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(bookAppointmentSchema)) body: BookAppointmentRequest,
  ): Promise<AppointmentView> {
    return this.appointments.book(user, body);
  }

  @Get("mine")
  @RequirePermission("appointment:view-own")
  listMine(@CurrentUser() user: AuthUser): Promise<AppointmentView[]> {
    return this.appointments.listMine(user);
  }

  @Post(":id/cancel")
  @HttpCode(200)
  @RequirePermission("appointment:cancel")
  cancel(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
  ): Promise<AppointmentView> {
    return this.appointments.cancel(user, id);
  }

  /** Solo recepción: el permiso `appointment:reschedule` no lo tiene ningún otro rol. */
  @Post(":id/reschedule")
  @HttpCode(200)
  @RequirePermission("appointment:reschedule")
  reschedule(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(rescheduleAppointmentSchema)) body: RescheduleAppointmentRequest,
  ): Promise<AppointmentView> {
    return this.appointments.reschedule(user, id, body);
  }
}
