import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AppointmentCard } from "./AppointmentCard";
import { appointmentView } from "../../test/fixtures";

const HOUR = 60 * 60 * 1000;
const now = new Date("2026-12-15T12:00:00.000Z");

const appointment = (hoursAhead: number) =>
  appointmentView({
    id: "t1",
    startsAt: new Date(now.getTime() + hoursAhead * HOUR).toISOString(),
  });

function renderCard(hoursAhead: number, onCancel = vi.fn()) {
  render(
    <AppointmentCard
      appointment={appointment(hoursAhead)}
      now={now}
      windowHours={24}
      onCancel={onCancel}
    />,
  );
  return onCancel;
}

describe("AppointmentCard", () => {
  it("nunca ofrece reprogramar: eso lo hace recepción", () => {
    renderCard(72);
    expect(screen.queryByRole("button", { name: /reprogramar/i })).not.toBeInTheDocument();
  });

  it("permite cancelar con más de 24 h, tras confirmar", async () => {
    const user = userEvent.setup();
    const onCancel = renderCard(72);
    await user.click(screen.getByRole("button", { name: "Cancelar turno" }));
    expect(onCancel).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Sí, cancelar turno" }));
    expect(onCancel).toHaveBeenCalledWith("t1");
  });

  it("permite volver atrás sin cancelar", async () => {
    const user = userEvent.setup();
    const onCancel = renderCard(72);
    await user.click(screen.getByRole("button", { name: "Cancelar turno" }));
    await user.click(screen.getByRole("button", { name: "Volver" }));
    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Cancelar turno" })).toBeEnabled();
  });

  it("deshabilita la cancelación con menos de 24 h y explica qué hacer", () => {
    renderCard(10);
    expect(screen.getByRole("button", { name: "Cancelar turno" })).toBeDisabled();
    expect(
      screen.getByText(/Faltan menos de 24 h\. Comunicate con recepción\./),
    ).toBeInTheDocument();
  });

  it("con exactamente 24 h todavía permite cancelar", () => {
    renderCard(24);
    expect(screen.getByRole("button", { name: "Cancelar turno" })).toBeEnabled();
  });

  it("muestra especialidad, profesional y estado", () => {
    renderCard(72);
    expect(screen.getByText("Cardiología")).toBeInTheDocument();
    expect(screen.getByText("Dra. Lucía Ferreyra")).toBeInTheDocument();
    expect(screen.getByText("Confirmado")).toBeInTheDocument();
  });

  it("mientras se cancela, bloquea el botón para no repetir el pedido", () => {
    render(
      <AppointmentCard
        appointment={appointment(72)}
        now={now}
        windowHours={24}
        onCancel={vi.fn()}
        cancelling
      />,
    );
    expect(screen.getByRole("button", { name: "Cancelando…" })).toBeDisabled();
  });

  it("un turno ya cancelado no muestra acciones", () => {
    render(
      <AppointmentCard
        appointment={{ ...appointment(72), status: "cancelled" }}
        now={now}
        windowHours={24}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText("Cancelado")).toBeInTheDocument();
  });
});
