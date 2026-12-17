import { Controller, Get } from "@nestjs/common";
import { ApiOkResponse, ApiTags } from "@nestjs/swagger";
import { Public } from "../auth/auth.decorators";
import { PATIENT_CANCELLATION_WINDOW_HOURS, type PoliciesResponse } from "@fortinero/schemas";

@ApiTags("políticas")
@Public()
@Controller("policies")
export class PoliciesController {
  /** Expone las reglas vigentes para que las apps web no repitan constantes. */
  @Get()
  @ApiOkResponse({ description: "Políticas del hospital, por ejemplo la ventana de cancelación." })
  get(): PoliciesResponse {
    return { patientCancellationWindowHours: PATIENT_CANCELLATION_WINDOW_HOURS };
  }
}
