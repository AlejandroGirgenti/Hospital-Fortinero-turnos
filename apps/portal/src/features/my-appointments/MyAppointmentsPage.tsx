import { useState } from "react";
import { usePolicies } from "../../shared/api/use-policies";
import { AppointmentCard } from "./AppointmentCard";
import { createDemoAppointments, type DemoAppointment } from "./fixtures";

export function MyAppointmentsPage() {
  const { patientCancellationWindowHours } = usePolicies();
  const [now] = useState(() => new Date());
  const [appointments, setAppointments] = useState<DemoAppointment[]>(() =>
    createDemoAppointments(now),
  );

  const cancel = (id: string) =>
    setAppointments((current) =>
      current.map((item) => (item.id === id ? { ...item, status: "cancelled" } : item)),
    );

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl font-bold text-ink-900">Mis turnos</h1>
      <div className="flex flex-col gap-4">
        {appointments.map((appointment) => (
          <AppointmentCard
            key={appointment.id}
            appointment={appointment}
            now={now}
            windowHours={patientCancellationWindowHours}
            onCancel={cancel}
          />
        ))}
      </div>
    </div>
  );
}
