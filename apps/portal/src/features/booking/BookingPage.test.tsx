import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BookingPage } from "./BookingPage";
import { useBookingStore } from "./booking-store";

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <BookingPage />
    </QueryClientProvider>,
  );
}

describe("BookingPage", () => {
  beforeEach(() => {
    useBookingStore.getState().reset();
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve(
          new Response(JSON.stringify({ patientCancellationWindowHours: 24 }), { status: 200 }),
        ),
      ),
    );
  });

  it("deshabilita Continuar hasta elegir día y horario", async () => {
    const user = userEvent.setup();
    renderPage();
    const next = screen.getByRole("button", { name: "Continuar" });
    expect(next).toBeDisabled();

    await user.click(screen.getByRole("button", { name: /Mié/ }));
    expect(next).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "10:00" }));
    expect(next).toBeEnabled();
  });

  it("descarta el horario al cambiar de día", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole("button", { name: /Mié/ }));
    await user.click(screen.getByRole("button", { name: "10:00" }));
    await user.click(screen.getByRole("button", { name: /Jue/ }));
    expect(screen.getByRole("button", { name: "Continuar" })).toBeDisabled();
  });

  it("no permite elegir un horario ocupado ni un día sin turnos", async () => {
    const user = userEvent.setup();
    renderPage();
    expect(screen.getByRole("button", { name: /Vie/ })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: /Mié/ }));
    expect(screen.getByRole("button", { name: "09:30, ocupado" })).toBeDisabled();
  });

  it("informa la ventana de cancelación que devuelve la API", async () => {
    renderPage();
    expect(await screen.findByText(/hasta 24 horas antes/)).toBeInTheDocument();
  });
});
