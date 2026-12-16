import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ReceptionPage } from "./ReceptionPage";

describe("ReceptionPage", () => {
  it("recepción puede reprogramar turnos confirmados", async () => {
    const user = userEvent.setup();
    render(<ReceptionPage />);
    await user.click(screen.getByRole("button", { name: "Reprogramar: Camila Rosales" }));
    expect(screen.getByText(/Reprogramando el turno de Camila Rosales/)).toBeInTheDocument();
  });

  it("anula un turno y deja de ofrecer acciones sobre él", async () => {
    const user = userEvent.setup();
    render(<ReceptionPage />);
    const row = screen.getByRole("row", { name: /Bruno Echeverría/ });
    await user.click(within(row).getByRole("button", { name: "Anular: Bruno Echeverría" }));
    expect(within(row).getByText("Cancelado")).toBeInTheDocument();
    expect(within(row).queryByRole("button")).not.toBeInTheDocument();
  });

  it("un turno cancelado no se puede reprogramar", () => {
    render(<ReceptionPage />);
    const row = screen.getByRole("row", { name: /Irene Maidana/ });
    expect(within(row).queryByRole("button")).not.toBeInTheDocument();
  });
});
