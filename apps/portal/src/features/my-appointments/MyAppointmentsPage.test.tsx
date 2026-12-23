import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { appointmentView } from "../../test/fixtures";
import { mockApi } from "../../test/mock-api";
import { renderRoutes } from "../../test/render";
import { MyAppointmentsPage } from "./MyAppointmentsPage";

const NOW = new Date("2026-12-18T15:00:00.000Z");
const HOUR = 3_600_000;
const inHours = (hours: number) => new Date(NOW.getTime() + hours * HOUR).toISOString();

const policies = {
  "GET /api/v1/policies": () => ({ body: { patientCancellationWindowHours: 24 } }),
};

function renderPage() {
  return renderRoutes([{ path: "/mis-turnos", element: <MyAppointmentsPage /> }], "/mis-turnos");
}

describe("MyAppointmentsPage", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("separa próximos de anteriores y cancelados", async () => {
    mockApi({
      ...policies,
      "GET /api/v1/appointments/mine": () => ({
        body: [
          appointmentView({
            id: "a0000000-0000-4000-8000-000000000001",
            startsAt: inHours(72),
            endsAt: inHours(73),
          }),
          appointmentView({
            id: "a0000000-0000-4000-8000-000000000002",
            startsAt: inHours(-72),
            endsAt: inHours(-71),
            status: "attended",
          }),
          appointmentView({
            id: "a0000000-0000-4000-8000-000000000003",
            startsAt: inHours(96),
            endsAt: inHours(97),
            status: "cancelled",
          }),
        ],
      }),
    });
    renderPage();
    const upcoming = await screen.findByRole("region", { name: "Próximos" });
    expect(within(upcoming).getAllByRole("heading", { level: 3 })).toHaveLength(1);
    const past = screen.getByRole("region", { name: "Anteriores y cancelados" });
    expect(within(past).getAllByRole("heading", { level: 3 })).toHaveLength(2);
  });

  it("cancela con confirmación y recarga la lista desde la API", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const id = "a0000000-0000-4000-8000-000000000001";
    const confirmed = appointmentView({ id, startsAt: inHours(72), endsAt: inHours(73) });
    const { calls } = mockApi({
      ...policies,
      "GET /api/v1/appointments/mine": [
        () => ({ body: [confirmed] }),
        () => ({ body: [{ ...confirmed, status: "cancelled" }] }),
      ],
      [`POST /api/v1/appointments/${id}/cancel`]: () => ({
        body: { ...confirmed, status: "cancelled", version: 2 },
      }),
    });
    renderPage();
    await user.click(await screen.findByRole("button", { name: "Cancelar turno" }));
    await user.click(screen.getByRole("button", { name: "Sí, cancelar turno" }));

    expect(await screen.findByText("Cancelado")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancelar turno" })).not.toBeInTheDocument();
    expect(calls.some((call) => call.method === "POST" && call.path.endsWith("/cancel"))).toBe(
      true,
    );
  });

  it("con menos de 24 h no deja cancelar y explica qué hacer", async () => {
    mockApi({
      ...policies,
      "GET /api/v1/appointments/mine": () => ({
        body: [appointmentView({ startsAt: inHours(10), endsAt: inHours(11) })],
      }),
    });
    renderPage();
    expect(await screen.findByRole("button", { name: "Cancelar turno" })).toBeDisabled();
    expect(screen.getByText(/Comunicate con recepción/)).toBeInTheDocument();
  });

  it("si la API rechaza la cancelación, muestra su motivo y recarga la lista", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const id = "a0000000-0000-4000-8000-000000000001";
    const confirmed = appointmentView({ id, startsAt: inHours(25), endsAt: inHours(26) });
    const { calls } = mockApi({
      ...policies,
      "GET /api/v1/appointments/mine": () => ({ body: [confirmed] }),
      [`POST /api/v1/appointments/${id}/cancel`]: () => ({
        status: 409,
        body: {
          code: "too-late",
          message: "Faltan menos de 24 h para el turno. Comunicate con recepción.",
        },
      }),
    });
    renderPage();
    await user.click(await screen.findByRole("button", { name: "Cancelar turno" }));
    await user.click(screen.getByRole("button", { name: "Sí, cancelar turno" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/Faltan menos de 24 h/);
    await waitFor(() =>
      expect(calls.filter((call) => call.path === "/api/v1/appointments/mine")).toHaveLength(2),
    );
  });

  it("sin turnos invita a reservar", async () => {
    mockApi({ ...policies, "GET /api/v1/appointments/mine": () => ({ body: [] }) });
    renderPage();
    expect(await screen.findByText("Todavía no tenés turnos.")).toBeInTheDocument();
  });

  it("si no puede cargar los turnos, permite reintentar", async () => {
    mockApi({ ...policies, "GET /api/v1/appointments/mine": () => ({ status: 500, body: {} }) });
    renderPage();
    expect(await screen.findByRole("button", { name: "Reintentar" })).toBeInTheDocument();
  });
});
