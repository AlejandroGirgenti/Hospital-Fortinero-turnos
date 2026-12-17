import { Controller, Get } from "@nestjs/common";
import { ApiOkResponse, ApiTags } from "@nestjs/swagger";
import { SkipThrottle } from "@nestjs/throttler";
import { Public } from "../auth/auth.decorators";

@ApiTags("sistema")
@Public()
// Los balanceadores consultan /health todo el tiempo desde la misma IP.
@SkipThrottle()
@Controller("health")
export class HealthController {
  @Get()
  @ApiOkResponse({ description: "La API está en funcionamiento." })
  check(): { status: "ok"; uptimeSeconds: number } {
    return { status: "ok", uptimeSeconds: Math.round(process.uptime()) };
  }
}
