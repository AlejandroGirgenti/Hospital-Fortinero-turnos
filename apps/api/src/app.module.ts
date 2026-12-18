import { Module, type DynamicModule } from "@nestjs/common";
import { AppointmentsModule } from "./appointments/appointments.module";
import { AuditModule } from "./audit/audit.service";
import { AuthModule } from "./auth/auth.module";
import type { Env } from "./config/env";
import { EnvModule } from "./config/env.module";
import { DatabaseModule } from "./database/database.module";
import { HealthModule } from "./health/health.module";
import { PoliciesModule } from "./policies/policies.module";
import { SecurityModule } from "./security.module";

@Module({})
export class AppModule {
  static forRoot(env: Env): DynamicModule {
    return {
      module: AppModule,
      imports: [
        EnvModule.forRoot(env),
        DatabaseModule,
        AuditModule,
        AuthModule,
        AppointmentsModule,
        SecurityModule,
        HealthModule,
        PoliciesModule,
      ],
    };
  }
}
