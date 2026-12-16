import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AgendaPage } from "./AgendaPage";

describe("AgendaPage", () => {
  it("el profesional no puede reprogramar ni anular turnos", () => {
    render(<AgendaPage />);
    expect(screen.queryByRole("button", { name: /reprogramar/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /anular/i })).not.toBeInTheDocument();
  });

  it("marca un turno confirmado como presente", async () => {
    const user = userEvent.setup();
    render(<AgendaPage />);
    const row = screen.getByRole("row", { name: /Irene Maidana/ });
    expect(within(row).getByText("Confirmado")).toBeInTheDocument();

    await user.click(within(row).getByRole("button", { name: "Marcar presente: Irene Maidana" }));

    expect(within(row).getByText("Presente")).toBeInTheDocument();
    expect(
      within(row).getByRole("button", { name: "Marcar atendido: Irene Maidana" }),
    ).toBeInTheDocument();
  });

  it("un turno ya atendido no ofrece más acciones", () => {
    render(<AgendaPage />);
    const row = screen.getByRole("row", { name: /Camila Rosales/ });
    expect(within(row).queryByRole("button")).not.toBeInTheDocument();
  });
});
