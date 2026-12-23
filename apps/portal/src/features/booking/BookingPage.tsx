import {
  Button,
  Callout,
  Card,
  DayButton,
  SelectField,
  SlotButton,
  TextField,
} from "@fortinero/ui";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ApiError } from "../../shared/api/http";
import { usePolicies } from "../../shared/api/use-policies";
import {
  dateKeyParts,
  formatDateKey,
  formatDateTime,
  formatTime,
} from "../../shared/lib/format-date";
import { useBookAppointment, usePractitioners, useSlots, useSpecialties } from "./booking-api";
import { useBookingStore } from "./booking-store";
import { buildDays } from "./days";

/** Qué le decimos a la persona según el código estable de la API (nunca según su texto). */
function bookingErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case "slot-taken":
        return "Ese horario se acaba de ocupar. Elegí otro de los que quedan libres.";
      case "patient-busy":
        return "Ya tenés un turno en ese horario. Elegí otro o revisá “Mis turnos”.";
      case "invalid-slot":
      case "outside-booking-window":
        return error.message;
    }
    if (error.status === undefined) return error.message;
    if (error.status === 429) return "Hiciste demasiadas solicitudes. Esperá un momento.";
  }
  return "No pudimos reservar el turno. Intentá de nuevo en unos minutos.";
}

export function BookingPage() {
  const navigate = useNavigate();
  const { patientCancellationWindowHours } = usePolicies();
  const store = useBookingStore();
  const { specialtyId, practitionerId } = store;

  const specialties = useSpecialties();
  const practitioners = usePractitioners(specialtyId);
  const slots = useSlots(practitionerId);
  const book = useBookAppointment();

  const [now] = useState(() => new Date());
  const days = useMemo(() => buildDays(slots.data?.slots ?? [], now), [slots.data, now]);

  // La selección se valida contra los datos vigentes: si al refrescar el horario
  // ya no existe, deja de estar elegido sin necesidad de efectos.
  const day = days.find(
    (candidate) => candidate.key === store.dayKey && candidate.slots.length > 0,
  );
  const slot = day?.slots.find((candidate) => candidate.startsAt === store.startsAt);
  const practitioner = practitioners.data?.find((candidate) => candidate.id === practitionerId);

  const confirm = () => {
    if (!slot || !practitioner) return;
    const reason = store.reason.trim();
    book.mutate(
      {
        practitionerId: practitioner.id,
        startsAt: slot.startsAt,
        ...(reason ? { reason } : {}),
      },
      {
        onSuccess: () => {
          store.reset();
          void navigate("/mis-turnos", { state: { booked: true } });
        },
        // Si la API rechazó el horario (ya no está libre, es inválido…), deja de estar elegido.
        onError: (error) => {
          if (error instanceof ApiError && error.code) store.clearSlot();
        },
      },
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl font-bold text-ink-900">Reservar turno</h1>

      <Card className="flex flex-col gap-4">
        <h2 className="font-display text-lg font-bold">1. Elegí especialidad y profesional</h2>
        {specialties.isError ? (
          <Callout tone="danger">
            No pudimos cargar las especialidades.{" "}
            <button
              type="button"
              className="font-semibold underline"
              onClick={() => void specialties.refetch()}
            >
              Reintentar
            </button>
          </Callout>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Especialidad"
            value={specialtyId}
            disabled={specialties.isPending}
            onChange={(event) => store.selectSpecialty(event.target.value)}
          >
            <option value="">
              {specialties.isPending ? "Cargando…" : "Elegí una especialidad"}
            </option>
            {specialties.data?.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </SelectField>
          <SelectField
            label="Profesional"
            value={practitioner ? practitionerId : ""}
            disabled={specialtyId === "" || practitioners.isPending}
            onChange={(event) => store.selectPractitioner(event.target.value)}
            helper={specialtyId === "" ? "Primero elegí la especialidad." : undefined}
          >
            <option value="">
              {specialtyId !== "" && practitioners.isPending ? "Cargando…" : "Elegí un profesional"}
            </option>
            {practitioners.data?.map((item) => (
              <option key={item.id} value={item.id}>
                {item.fullName}
              </option>
            ))}
          </SelectField>
        </div>
        {practitioners.isError ? (
          <Callout tone="danger">No pudimos cargar los profesionales. Probá de nuevo.</Callout>
        ) : null}
      </Card>

      {practitioner ? (
        <Card className="flex flex-col gap-4">
          <h2 id="dia" className="font-display text-lg font-bold">
            2. Elegí el día
          </h2>
          {slots.isPending ? (
            <p role="status" className="text-ink-700">
              Buscando horarios…
            </p>
          ) : slots.isError ? (
            <Callout tone="danger">
              No pudimos cargar los horarios.{" "}
              <button
                type="button"
                className="font-semibold underline"
                onClick={() => void slots.refetch()}
              >
                Reintentar
              </button>
            </Callout>
          ) : (
            <>
              {days.every((item) => item.slots.length === 0) ? (
                <Callout tone="warning">
                  {practitioner.fullName} no tiene horarios libres en los próximos días. Probá con
                  otro profesional.
                </Callout>
              ) : null}
              <div
                role="group"
                aria-labelledby="dia"
                className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-7"
              >
                {days.map((item) => {
                  const parts = dateKeyParts(item.key);
                  return (
                    <DayButton
                      key={item.key}
                      weekday={parts.weekday}
                      day={parts.day}
                      unavailable={item.slots.length === 0}
                      selected={item.key === day?.key}
                      onClick={() => store.selectDay(item.key)}
                    />
                  );
                })}
              </div>
            </>
          )}
        </Card>
      ) : null}

      {day ? (
        <Card className="flex flex-col gap-4">
          <h2 id="horario" className="font-display text-lg font-bold">
            3. Elegí el horario
          </h2>
          <p className="text-ink-700">Horarios libres del {formatDateKey(day.key)}.</p>
          <div
            role="group"
            aria-labelledby="horario"
            className="grid grid-cols-3 gap-3 sm:grid-cols-4"
          >
            {day.slots.map((item) => (
              <SlotButton
                key={item.startsAt}
                time={formatTime(new Date(item.startsAt))}
                selected={item.startsAt === slot?.startsAt}
                onClick={() => store.selectSlot(item.startsAt)}
              />
            ))}
          </div>
        </Card>
      ) : null}

      {slot && practitioner ? (
        <Card className="flex flex-col gap-4">
          <h2 className="font-display text-lg font-bold">4. Confirmá tu turno</h2>
          <p className="text-ink-900">
            <strong>{practitioner.specialtyName}</strong> con {practitioner.fullName},{" "}
            {formatDateTime(new Date(slot.startsAt))}.
          </p>
          <TextField
            label="Motivo de la consulta (opcional)"
            maxLength={500}
            value={store.reason}
            onChange={(event) => store.setReason(event.target.value)}
          />
        </Card>
      ) : null}

      {book.isError ? <Callout tone="danger">{bookingErrorMessage(book.error)}</Callout> : null}

      <Callout>
        Una vez confirmado, podés cancelar hasta {patientCancellationWindowHours} horas antes. Para
        cambiar la fecha, comunicate con recepción.
      </Callout>

      <div className="flex gap-3">
        <Button disabled={!slot || book.isPending} onClick={confirm}>
          {book.isPending ? "Reservando…" : "Confirmar turno"}
        </Button>
        <Button
          variant="quiet"
          onClick={() => {
            store.reset();
            book.reset();
          }}
        >
          Empezar de nuevo
        </Button>
      </div>
    </div>
  );
}
