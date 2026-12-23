import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  Button,
  buttonClasses,
  Callout,
  DayButton,
  SelectField,
  SlotButton,
  STATUS_LABELS,
  StatusBadge,
  TextField,
  type AppointmentStatus,
} from "./index";

describe("Button", () => {
  it("es de tipo button por defecto, para no enviar formularios sin querer", () => {
    render(<Button>Continuar</Button>);
    expect(screen.getByRole("button", { name: "Continuar" })).toHaveAttribute("type", "button");
  });

  it("aplica la variante y el tamaño pedidos", () => {
    render(
      <Button variant="secondary" size="sm">
        Reprogramar
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Reprogramar" });
    expect(button).toHaveClass("bg-surface", "min-h-9");
  });

  it("no dispara onClick cuando está deshabilitado", async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Cancelar turno
      </Button>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Cancelar turno" }));
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("buttonClasses", () => {
  it("da aspecto de botón a un enlace sin anidar elementos", () => {
    render(
      <a href="/reservar" className={buttonClasses({ variant: "primary", className: "w-full" })}>
        Reservar
      </a>,
    );
    expect(screen.getByRole("link", { name: "Reservar" })).toHaveClass(
      "bg-accent",
      "text-on-accent",
      "w-full",
    );
  });
});

describe("StatusBadge", () => {
  const statuses = Object.keys(STATUS_LABELS) as AppointmentStatus[];

  it.each(statuses)("muestra la etiqueta de texto del estado %s", (status) => {
    render(<StatusBadge status={status} />);
    expect(screen.getByText(STATUS_LABELS[status])).toBeInTheDocument();
  });

  it("permite reemplazar la etiqueta sin perder el estilo", () => {
    render(<StatusBadge status="absent">No vino</StatusBadge>);
    expect(screen.getByText("No vino")).toHaveClass("bg-warning-bg");
  });
});

describe("SlotButton", () => {
  it("expone si está elegido con aria-pressed", () => {
    render(<SlotButton time="10:30" selected />);
    expect(screen.getByRole("button", { name: "10:30" })).toHaveAttribute("aria-pressed", "true");
  });

  it("un horario ocupado está deshabilitado y lo dice en texto", () => {
    render(<SlotButton time="11:00" busy />);
    const slot = screen.getByRole("button", { name: "11:00, ocupado" });
    expect(slot).toBeDisabled();
    expect(slot).toHaveClass("line-through");
  });

  it("avisa cuando se elige un horario libre", async () => {
    const onClick = vi.fn();
    render(<SlotButton time="09:30" onClick={onClick} />);
    await userEvent.click(screen.getByRole("button", { name: "09:30" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe("DayButton", () => {
  it("un día sin turnos está deshabilitado y lo dice en texto", () => {
    render(<DayButton weekday="Jue" day={17} unavailable />);
    expect(screen.getByRole("button")).toBeDisabled();
    expect(screen.getByText("Sin turnos")).toBeInTheDocument();
  });

  it("marca el día elegido", () => {
    render(<DayButton weekday="Mié" day={16} selected />);
    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "true");
  });
});

describe("TextField", () => {
  it("asocia la etiqueta con el campo", () => {
    render(<TextField label="DNI" />);
    expect(screen.getByLabelText("DNI")).toBeInTheDocument();
  });

  it("describe el campo con la ayuda", () => {
    render(<TextField label="DNI" helper="Sin puntos ni espacios." />);
    expect(screen.getByLabelText("DNI")).toHaveAccessibleDescription("Sin puntos ni espacios.");
  });

  it("marca el error como inválido y lo explica con texto", () => {
    render(<TextField label="Email" error="Falta el dominio" />);
    const input = screen.getByLabelText("Email");
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription("Falta el dominio");
  });

  it("conserva el aria-describedby que pase quien lo usa", () => {
    render(
      <>
        <p id="externo">Dato adicional</p>
        <TextField label="Email" aria-describedby="externo" helper="Ayuda" />
      </>,
    );
    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription("Dato adicional Ayuda");
  });
});

describe("Callout", () => {
  it("el error se anuncia como alerta", () => {
    render(<Callout tone="danger">Ese horario ya fue reservado.</Callout>);
    expect(screen.getByRole("alert")).toHaveTextContent("Ese horario ya fue reservado.");
  });

  it("el aviso informativo es una nota", () => {
    render(<Callout>Podés cancelar hasta 24 h antes.</Callout>);
    expect(screen.getByRole("note")).toBeInTheDocument();
  });
});

describe("SelectField", () => {
  it("asocia la etiqueta con la lista y permite elegir una opción", async () => {
    const user = userEvent.setup();
    render(
      <SelectField label="Especialidad" defaultValue="">
        <option value="">Elegí una</option>
        <option value="c">Cardiología</option>
      </SelectField>,
    );
    const select = screen.getByLabelText("Especialidad");
    await user.selectOptions(select, "Cardiología");
    expect(select).toHaveValue("c");
  });

  it("vincula la ayuda y el error con la lista", () => {
    render(
      <SelectField label="Profesional" helper="Primero elegí la especialidad." error="Elegí uno.">
        <option value="">-</option>
      </SelectField>,
    );
    const select = screen.getByLabelText("Profesional");
    expect(select).toHaveAttribute("aria-invalid", "true");
    expect(select).toHaveAccessibleDescription("Primero elegí la especialidad. Elegí uno.");
  });
});
