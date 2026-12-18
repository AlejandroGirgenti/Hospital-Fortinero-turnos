import { Module } from "@nestjs/common";
import { AuditModule } from "../audit/audit.service";
import { AppointmentsController } from "./appointments.controller";
import { AppointmentsService } from "./appointments.service";
import { AvailabilityService } from "./availability.service";
import { CatalogController } from "./catalog.controller";

@Module({
  imports: [AuditModule],
  controllers: [AppointmentsController, CatalogController],
  providers: [AppointmentsService, AvailabilityService],
})
export class AppointmentsModule {}
