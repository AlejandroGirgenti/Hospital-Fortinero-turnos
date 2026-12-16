import { canPatientCancel } from "@fortinero/schemas";
import { Button, Callout, Card, StatusBadge } from "@fortinero/ui";
import { useState } from "react";
import { formatDateTime } from "../../shared/lib/format-date";
import type { DemoAppointment } from "./fixtures";

export interface AppointmentCardProps {
  appointment: DemoAppointment;
  /** Instante de referencia: se recibe para que la tarjeta sea determinista y fácil de probar. */
  now: Date;
  windowHours: number;
  onCancel: (id: string) => void;
}

/**
 * El paciente solo puede cancelar. No hay botón de reprogramar a propósito:
 * reprogramar es una acción exclusiva de recepción (ver `PERMISSIONS`).
 */
export function AppointmentCard({ appointment, now, windowHours, onCancel }: AppointmentCardProps) {
  const [confirming, setConfirming] = useState(false);
  const decision = canPatientCancel(
    { status: appointment.status, startsAt: appointment.startsAt, now },
    windowHours,
  );

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-bold text-ink-900">{appointment.specialty}</h2>
          <p className="text-ink-700">{appointment.practitioner}</p>
        </div>
        <StatusBadge status={appointment.status} />
      </div>
      <p className="text-ink-900">{formatDateTime(appointment.startsAt)}</p>

      {appointment.status === "confirmed" ? (
        <>
          {!decision.allowed && decision.reason === "too-late" ? (
            <Callout tone="warning">
              Faltan menos de {windowHours} h. Comunicate con recepción.
            </Callout>
          ) : null}

          {confirming ? (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-ink-900">¿Confirmás la cancelación?</span>
              <Button
                variant="secondary"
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
                disabled={!decision.allowed}
                onClick={() => setConfirming(true)}
              >
                Cancelar turno
              </Button>
            </div>
          )}
        </>
      ) : null}
    </Card>
  );
}
