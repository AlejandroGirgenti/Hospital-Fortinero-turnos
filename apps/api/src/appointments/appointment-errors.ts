import { HttpException, HttpStatus } from "@nestjs/common";
import { BOOKING_HORIZON_DAYS, type AppointmentErrorCode } from "@fortinero/schemas";

const MESSAGES: Record<AppointmentErrorCode, string> = {
  "slot-taken": "Ese horario ya no está disponible. Elegí otro.",
  "patient-busy": "El paciente ya tiene un turno en ese horario.",
  "invalid-slot": "Ese horario no pertenece a la agenda del profesional.",
  "outside-booking-window": `Solo se pueden reservar turnos futuros, hasta ${BOOKING_HORIZON_DAYS} días hacia adelante.`,
  "stale-version": "El turno cambió mientras lo mirabas. Recargá e intentá de nuevo.",
  "not-confirmed": "Solo se puede modificar un turno confirmado.",
  "already-started": "El turno ya comenzó.",
  "too-late": "Faltan menos de 24 h para el turno. Comunicate con recepción.",
  "same-slot": "El nuevo horario es igual al actual.",
};

/**
 * Error de reglas de turnos con un `code` estable: las aplicaciones web lo usan
 * para decidir qué mostrar sin depender del texto.
 */
export function appointmentError(
  status: HttpStatus.BAD_REQUEST | HttpStatus.CONFLICT,
  code: AppointmentErrorCode,
  message: string = MESSAGES[code],
): HttpException {
  return new HttpException(
    {
      statusCode: status,
      error: status === HttpStatus.CONFLICT ? "Conflict" : "Bad Request",
      code,
      message,
    },
    status,
  );
}
