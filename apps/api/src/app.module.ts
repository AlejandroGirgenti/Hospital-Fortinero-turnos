import { Module } from "@nestjs/common";
import { HealthModule } from "./health/health.module";
import { PoliciesModule } from "./policies/policies.module";

@Module({ imports: [HealthModule, PoliciesModule] })
export class AppModule {}
