import { buttonClasses, Callout } from "@fortinero/ui";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ApiError } from "../../shared/api/http";
import { usePolicies } from "../../shared/api/use-policies";
import { AppointmentCard } from "./AppointmentCard";
import { useCancelAppointment, useMyAppointments } from "./appointments-api";

function cancelErrorMessage(error: unknown): string {
  if (error instanceof ApiError && (error.code || error.status === undefined)) return error.message;
  return "No pudimos cancelar el turno. Intentá de nuevo en unos minutos.";
}

export function MyAppointmentsPage() {
  const { patientCancellationWindowHours } = usePolicies();
  const location = useLocation();
  const justBooked = (location.state as { booked?: boolean } | null)?.booked === true;
  const [now] = useState(() => new Date());
  const appointments = useMyAppointments();
  const cancel = useCancelAppointment();

  const all = appointments.data ?? [];
  const upcoming = all
    .filter((item) => item.status === "confirmed" && new Date(item.endsAt) > now)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const upcomingIds = new Set(upcoming.map((item) => item.id));
  const past = all
    .filter((item) => !upcomingIds.has(item.id))
    .sort((a, b) => b.startsAt.localeCompare(a.startsAt));

  const renderCard = (item: (typeof all)[number]) => (
    <AppointmentCard
      key={item.id}
      appointment={item}
      now={now}
      windowHours={patientCancellationWindowHours}
      cancelling={cancel.isPending && cancel.variables === item.id}
      onCancel={(id) => {
        cancel.reset();
        cancel.mutate(id);
      }}
    />
  );

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl font-bold text-ink-900">Mis turnos</h1>

      {justBooked ? <Callout>Tu turno quedó confirmado.</Callout> : null}
      {cancel.isError ? <Callout tone="danger">{cancelErrorMessage(cancel.error)}</Callout> : null}

      {appointments.isPending ? (
        <p role="status" className="text-ink-700">
          Cargando tus turnos…
        </p>
      ) : appointments.isError ? (
        <Callout tone="danger">
          No pudimos cargar tus turnos.{" "}
          <button
            type="button"
            className="font-semibold underline"
            onClick={() => void appointments.refetch()}
          >
            Reintentar
          </button>
        </Callout>
      ) : all.length === 0 ? (
        <div className="flex flex-col items-start gap-4">
          <p className="text-ink-700">Todavía no tenés turnos.</p>
          <Link to="/reservar" className={buttonClasses()}>
            Reservar turno
          </Link>
        </div>
      ) : (
        <>
          <section aria-labelledby="proximos" className="flex flex-col gap-4">
            <h2 id="proximos" className="font-display text-xl font-bold text-ink-900">
              Próximos
            </h2>
            {upcoming.length === 0 ? (
              <p className="text-ink-700">No tenés turnos próximos.</p>
            ) : (
              upcoming.map(renderCard)
            )}
          </section>
          {past.length > 0 ? (
            <section aria-labelledby="anteriores" className="flex flex-col gap-4">
              <h2 id="anteriores" className="font-display text-xl font-bold text-ink-900">
                Anteriores y cancelados
              </h2>
              {past.map(renderCard)}
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
