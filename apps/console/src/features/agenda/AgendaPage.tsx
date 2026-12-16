import { Button, StatusBadge } from "@fortinero/ui";
import type { AppointmentStatus } from "@fortinero/schemas";
import { useState } from "react";
import { DEMO_AGENDA } from "./fixtures";
import { AGENDA_ACTIONS } from "./transitions";

/**
 * Agenda del profesional. Puede marcar asistencia, pero no reprogramar ni anular:
 * esas acciones son de recepción.
 */
export function AgendaPage() {
  const [rows, setRows] = useState(DEMO_AGENDA);

  const changeStatus = (id: string, status: AppointmentStatus) =>
    setRows((current) => current.map((row) => (row.id === id ? { ...row, status } : row)));

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-2xl font-bold text-ink-900">Agenda del día</h1>
      <div className="overflow-x-auto rounded-lg border border-line bg-surface">
        <table className="w-full text-left text-[14px]">
          <caption className="sr-only">Turnos de hoy</caption>
          <thead className="border-b border-line bg-ground text-ink-700">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-semibold">
                Hora
              </th>
              <th scope="col" className="px-4 py-2.5 font-semibold">
                Paciente
              </th>
              <th scope="col" className="px-4 py-2.5 font-semibold">
                Motivo
              </th>
              <th scope="col" className="px-4 py-2.5 font-semibold">
                Estado
              </th>
              <th scope="col" className="px-4 py-2.5 font-semibold">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-line last:border-0">
                <td className="px-4 py-2.5">{row.time}</td>
                <td className="px-4 py-2.5 font-semibold text-ink-900">{row.patient}</td>
                <td className="px-4 py-2.5 text-ink-700">{row.reason}</td>
                <td className="px-4 py-2.5">
                  <StatusBadge status={row.status} />
                </td>
                <td className="px-4 py-2.5">
                  <div className="flex flex-wrap gap-2">
                    {AGENDA_ACTIONS.filter((action) => action.from === row.status).map((action) => (
                      <Button
                        key={action.label}
                        size="sm"
                        variant="secondary"
                        aria-label={`${action.label}: ${row.patient}`}
                        onClick={() => changeStatus(row.id, action.to)}
                      >
                        {action.label}
                      </Button>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
