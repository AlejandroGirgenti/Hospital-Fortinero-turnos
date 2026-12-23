import { canPatientCancel, type AppointmentView } from "@fortinero/schemas";
import { Button, Callout, Card, StatusBadge } from "@fortinero/ui";
import { useState } from "react";
import { formatDateTime } from "../../shared/lib/format-date";

export interface AppointmentCardProps {
  appointment: AppointmentView;
  /** Instante de referencia: se recibe para que la tarjeta sea determinista y fácil de probar. */
  now: Date;
  windowHours: number;
  onCancel: (id: string) => void;
  /** Hay una cancelación de este turno en curso. */
  cancelling?: boolean;
}

/**
 * El paciente solo puede cancelar. No hay botón de reprogramar a propósito:
 * reprogramar es una acción exclusiva de recepción (ver `PERMISSIONS`).
 */
export function AppointmentCard({
  appointment,
  now,
  windowHours,
  onCancel,
  cancelling = false,
}: AppointmentCardProps) {
  const [confirming, setConfirming] = useState(false);
  const startsAt = new Date(appointment.startsAt);
  const decision = canPatientCancel({ status: appointment.status, startsAt, now }, windowHours);

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-lg font-bold text-ink-900">
            {appointment.specialtyName}
          </h3>
          <p className="text-ink-700">{appointment.practitionerName}</p>
        </div>
        <StatusBadge status={appointment.status} />
      </div>
      <p className="text-ink-900">{formatDateTime(startsAt)}</p>

      {appointment.status === "confirmed" &&
      decision.allowed === false &&
      decision.reason === "too-late" ? (
        <Callout tone="warning">Faltan menos de {windowHours} h. Comunicate con recepción.</Callout>
      ) : null}

      {appointment.status === "confirmed" &&
      (decision.allowed || decision.reason === "too-late") ? (
        confirming ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-ink-900">¿Confirmás la cancelación?</span>
            <Button
              variant="secondary"
              disabled={cancelling}
              onClick={() => {
                onCancel(appointment.id);
                setConfirming(false);
              }}
            >
              Sí, cancelar turno
            </Button>
            <Button variant="quiet" onClick={() => setConfirming(false)}>
              Volver
            </Button>
          </div>
        ) : (
          <div>
            <Button
              variant="secondary"
              disabled={!decision.allowed || cancelling}
              onClick={() => setConfirming(true)}
            >
              {cancelling ? "Cancelando…" : "Cancelar turno"}
            </Button>
          </div>
        )
      ) : null}
    </Card>
  );
}
