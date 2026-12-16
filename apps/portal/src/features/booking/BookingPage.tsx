import { Button, Callout, Card, DayButton, SlotButton } from "@fortinero/ui";
import { useState } from "react";
import { usePolicies } from "../../shared/api/use-policies";
import { useBookingStore } from "./booking-store";
import { DEMO_DAYS } from "./fixtures";

export function BookingPage() {
  const { dayId, time, selectDay, selectTime, reset } = useBookingStore();
  const { patientCancellationWindowHours } = usePolicies();
  const [continued, setContinued] = useState(false);
  const day = DEMO_DAYS.find((candidate) => candidate.id === dayId);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl font-bold text-ink-900">Reservar turno</h1>

      <Card className="flex flex-col gap-4">
        <h2 id="dia" className="font-display text-lg font-bold">
          1. Elegí el día
        </h2>
        <div role="group" aria-labelledby="dia" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {DEMO_DAYS.map((item) => (
            <DayButton
              key={item.id}
              weekday={item.weekday}
              day={item.day}
              unavailable={item.unavailable}
              selected={item.id === dayId}
              onClick={() => selectDay(item.id)}
            />
          ))}
        </div>
      </Card>

      {day ? (
        <Card className="flex flex-col gap-4">
          <h2 id="horario" className="font-display text-lg font-bold">
            2. Elegí el horario
          </h2>
          <div
            role="group"
            aria-labelledby="horario"
            className="grid grid-cols-3 gap-3 sm:grid-cols-4"
          >
            {day.slots.map((slot) => (
              <SlotButton
                key={slot.time}
                time={slot.time}
                busy={slot.busy}
                selected={slot.time === time}
                onClick={() => selectTime(slot.time)}
              />
            ))}
          </div>
        </Card>
      ) : null}

      <Callout>
        Una vez confirmado, podés cancelar hasta {patientCancellationWindowHours} horas antes. Para
        cambiar la fecha, comunicate con recepción.
      </Callout>

      {continued ? (
        <Callout tone="warning">
          La reserva todavía no está conectada a la API de turnos (llega en la Fase 1).
        </Callout>
      ) : null}

      <div className="flex gap-3">
        <Button disabled={!day || !time} onClick={() => setContinued(true)}>
          Continuar
        </Button>
        <Button
          variant="quiet"
          onClick={() => {
            reset();
            setContinued(false);
          }}
        >
          Empezar de nuevo
        </Button>
      </div>
    </div>
  );
}
