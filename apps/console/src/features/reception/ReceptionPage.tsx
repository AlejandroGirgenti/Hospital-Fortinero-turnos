import { Button, Callout, StatusBadge } from "@fortinero/ui";
import { useState } from "react";
import { DEMO_RECEPTION } from "./fixtures";

/** Recepción es el único rol que reprograma turnos (ver `PERMISSIONS`). */
export function ReceptionPage() {
  const [rows, setRows] = useState(DEMO_RECEPTION);
  const [rescheduling, setRescheduling] = useState<string | null>(null);
  const target = rows.find((row) => row.id === rescheduling);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-2xl font-bold text-ink-900">Recepción</h1>

      {target ? (
        <Callout>
          Reprogramando el turno de {target.patient}. El selector de nuevo horario llega en la Fase
          2.
        </Callout>
      ) : null}

      <div className="overflow-x-auto rounded-lg border border-line bg-surface">
        <table className="w-full text-left text-[14px]">
          <caption className="sr-only">Turnos próximos</caption>
          <thead className="border-b border-line bg-ground text-ink-700">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-semibold">
                Fecha
              </th>
              <th scope="col" className="px-4 py-2.5 font-semibold">
                Paciente
              </th>
              <th scope="col" className="px-4 py-2.5 font-semibold">
                Profesional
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
                <td className="px-4 py-2.5">{row.when}</td>
                <td className="px-4 py-2.5 font-semibold text-ink-900">{row.patient}</td>
                <td className="px-4 py-2.5 text-ink-700">{row.practitioner}</td>
                <td className="px-4 py-2.5">
                  <StatusBadge status={row.status} />
                </td>
                <td className="px-4 py-2.5">
                  {row.status === "confirmed" ? (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        aria-label={`Reprogramar: ${row.patient}`}
                        onClick={() => setRescheduling(row.id)}
                      >
                        Reprogramar
                      </Button>
                      <Button
                        size="sm"
                        variant="quiet"
                        aria-label={`Anular: ${row.patient}`}
                        onClick={() =>
                          setRows((current) =>
                            current.map((item) =>
                              item.id === row.id ? { ...item, status: "cancelled" } : item,
                            ),
                          )
                        }
                      >
                        Anular
                      </Button>
                    </div>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
