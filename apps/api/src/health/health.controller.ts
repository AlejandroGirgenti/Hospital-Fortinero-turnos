import { Controller, Get } from "@nestjs/common";
import { ApiOkResponse, ApiTags } from "@nestjs/swagger";

@ApiTags("sistema")
@Controller("health")
export class HealthController {
  @Get()
  @ApiOkResponse({ description: "La API está en funcionamiento." })
  check(): { status: "ok"; uptimeSeconds: number } {
    return { status: "ok", uptimeSeconds: Math.round(process.uptime()) };
  }
}
