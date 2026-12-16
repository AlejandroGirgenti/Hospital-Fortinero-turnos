import { Card, buttonClasses } from "@fortinero/ui";
import { Link } from "react-router-dom";
import { usePolicies } from "../../shared/api/use-policies";

export function HomePage() {
  const { patientCancellationWindowHours } = usePolicies();

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4">
        <h1 className="font-display text-4xl font-bold text-ink-900">
          Pedí tu turno en pocos pasos
        </h1>
        <p className="max-w-xl text-lg text-ink-700">
          Elegí la especialidad, el día y el horario. Podés cancelar hasta{" "}
          {patientCancellationWindowHours} horas antes de la consulta.
        </p>
        <div>
          <Link to="/reservar" className={buttonClasses({ size: "lg" })}>
            Reservar turno
          </Link>
        </div>
      </section>
      <section aria-labelledby="como-funciona" className="grid gap-4 sm:grid-cols-3">
        <h2 id="como-funciona" className="sr-only">
          Cómo funciona
        </h2>
        {[
          ["1. Elegí", "La especialidad y el profesional."],
          ["2. Reservá", "El día y el horario que te quede cómodo."],
          ["3. Asistí", "Si no podés, cancelá a tiempo para liberar el horario."],
        ].map(([title, text]) => (
          <Card key={title}>
            <p className="font-display text-lg font-bold text-ink-900">{title}</p>
            <p className="mt-1 text-ink-700">{text}</p>
          </Card>
        ))}
      </section>
    </div>
  );
}
