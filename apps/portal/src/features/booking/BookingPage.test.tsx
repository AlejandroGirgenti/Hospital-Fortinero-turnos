import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { appointmentView, PRACTITIONER_ID, SPECIALTY_ID } from "../../test/fixtures";
import { mockApi } from "../../test/mock-api";
import { renderRoutes } from "../../test/render";
import { BookingPage } from "./BookingPage";
import { useBookingStore } from "./booking-store";

// "Hoy" para las pruebas: viernes 18/12/2026, 12:00 en Buenos Aires.
const NOW = new Date("2026-12-18T15:00:00.000Z");
// Lunes 21/12, 09:00 y 09:30 en Buenos Aires.
const SLOT_A = "2026-12-21T12:00:00.000Z";
const SLOT_B = "2026-12-21T12:30:00.000Z";

const catalog = {
  "GET /api/v1/policies": () => ({ body: { patientCancellationWindowHours: 24 } }),
  "GET /api/v1/specialties": () => ({ body: [{ id: SPECIALTY_ID, name: "Cardiología" }] }),
  "GET /api/v1/practitioners": () => ({
    body: [
      {
        id: PRACTITIONER_ID,
        fullName: "Dra. Lucía Ferreyra",
        specialtyId: SPECIALTY_ID,
        specialtyName: "Cardiología",
      },
    ],
  }),
};

const slotsResponse =
  (...startsAt: string[]) =>
  () => ({
    body: {
      practitionerId: PRACTITIONER_ID,
      slots: startsAt.map((value) => ({ startsAt: value, endsAt: value })),
    },
  });

function renderBooking() {
  return renderRoutes(
    [
      { path: "/reservar", element: <BookingPage /> },
      { path: "/mis-turnos", element: <h1>Mis turnos</h1> },
    ],
    "/reservar",
  );
}

async function chooseProfessional(user: ReturnType<typeof userEvent.setup>) {
  // Las opciones llegan de la API: se espera a que existan antes de elegirlas.
  await screen.findByRole("option", { name: "Cardiología" });
  await user.selectOptions(screen.getByLabelText("Especialidad"), "Cardiología");
  await screen.findByRole("option", { name: "Dra. Lucía Ferreyra" });
  await user.selectOptions(screen.getByLabelText("Profesional"), "Dra. Lucía Ferreyra");
}

describe("BookingPage", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
    useBookingStore.getState().reset();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("guía la reserva: especialidad, profesional, día y horario reales", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mockApi({
      ...catalog,
      [`GET /api/v1/practitioners/${PRACTITIONER_ID}/slots`]: slotsResponse(SLOT_A, SLOT_B),
    });
    renderBooking();

    expect(await screen.findByLabelText("Profesional")).toBeDisabled();
    await chooseProfessional(user);

    // Solo el lunes 21 tiene horarios; el resto de los días figura sin turnos.
    expect(await screen.findByRole("button", { name: /Lun 21/ })).toBeEnabled();
    expect(screen.getByRole("button", { name: /Sáb 19/ })).toBeDisabled();
    const confirm = screen.getByRole("button", { name: "Confirmar turno" });
    expect(confirm).toBeDisabled();

    await user.click(screen.getByRole("button", { name: /Lun 21/ }));
    expect(screen.getByRole("button", { name: "09:00" })).toBeInTheDocument();
    expect(confirm).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "09:30" }));
    expect(confirm).toBeEnabled();
  });

  it("descarta el horario al cambiar de día y al cambiar de profesional", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mockApi({
      ...catalog,
      [`GET /api/v1/practitioners/${PRACTITIONER_ID}/slots`]: slotsResponse(
        SLOT_A,
        "2026-12-22T12:00:00.000Z",
      ),
    });
    renderBooking();
    await chooseProfessional(user);
    await user.click(await screen.findByRole("button", { name: /Lun 21/ }));
    await user.click(screen.getByRole("button", { name: "09:00" }));
    await user.click(screen.getByRole("button", { name: /Mar 22/ }));
    expect(screen.getByRole("button", { name: "Confirmar turno" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "09:00" }));
    await user.selectOptions(screen.getByLabelText("Especialidad"), "");
    expect(screen.queryByRole("button", { name: "09:00" })).not.toBeInTheDocument();
  });

  it("reserva con el profesional y el horario elegidos y pasa a Mis turnos", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { calls } = mockApi({
      ...catalog,
      [`GET /api/v1/practitioners/${PRACTITIONER_ID}/slots`]: slotsResponse(SLOT_A, SLOT_B),
      "POST /api/v1/appointments": () => ({
        status: 201,
        body: appointmentView({ startsAt: SLOT_B }),
      }),
    });
    const { router } = renderBooking();
    await chooseProfessional(user);
    await user.click(await screen.findByRole("button", { name: /Lun 21/ }));
    await user.click(screen.getByRole("button", { name: "09:30" }));
    await user.type(screen.getByLabelText(/Motivo de la consulta/), "  Control anual  ");
    await user.click(screen.getByRole("button", { name: "Confirmar turno" }));

    await waitFor(() => expect(router.state.location.pathname).toBe("/mis-turnos"));
    expect(calls.find((call) => call.method === "POST")?.body).toEqual({
      practitionerId: PRACTITIONER_ID,
      startsAt: SLOT_B,
      reason: "Control anual",
    });
    expect(useBookingStore.getState().practitionerId).toBe("");
  });

  it("si el horario se ocupó, avisa, lo quita y vuelve a pedir los horarios libres", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { calls } = mockApi({
      ...catalog,
      [`GET /api/v1/practitioners/${PRACTITIONER_ID}/slots`]: [
        slotsResponse(SLOT_A, SLOT_B),
        slotsResponse(SLOT_A),
      ],
      "POST /api/v1/appointments": () => ({
        status: 409,
        body: { code: "slot-taken", message: "Ese horario ya no está disponible." },
      }),
    });
    renderBooking();
    await chooseProfessional(user);
    await user.click(await screen.findByRole("button", { name: /Lun 21/ }));
    await user.click(screen.getByRole("button", { name: "09:30" }));
    await user.click(screen.getByRole("button", { name: "Confirmar turno" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/se acaba de ocupar/);
    expect(screen.getByRole("button", { name: "Confirmar turno" })).toBeDisabled();
    await waitFor(() => expect(screen.queryByRole("button", { name: "09:30" })).toBeNull());
    expect(screen.getByRole("button", { name: "09:00" })).toBeInTheDocument();
    expect(calls.filter((call) => call.path.endsWith("/slots"))).toHaveLength(2);
  });

  it("si el paciente ya tiene un turno a esa hora, se lo explica", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mockApi({
      ...catalog,
      [`GET /api/v1/practitioners/${PRACTITIONER_ID}/slots`]: slotsResponse(SLOT_A),
      "POST /api/v1/appointments": () => ({
        status: 409,
        body: { code: "patient-busy", message: "El paciente ya tiene un turno en ese horario." },
      }),
    });
    renderBooking();
    await chooseProfessional(user);
    await user.click(await screen.findByRole("button", { name: /Lun 21/ }));
    await user.click(screen.getByRole("button", { name: "09:00" }));
    await user.click(screen.getByRole("button", { name: "Confirmar turno" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/Ya tenés un turno en ese horario/);
  });

  it("avisa cuando el profesional no tiene horarios libres", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mockApi({
      ...catalog,
      [`GET /api/v1/practitioners/${PRACTITIONER_ID}/slots`]: slotsResponse(),
    });
    renderBooking();
    await chooseProfessional(user);
    expect(await screen.findByText(/no tiene horarios libres/)).toBeInTheDocument();
  });

  it("informa la ventana de cancelación que devuelve la API", async () => {
    mockApi(catalog);
    renderBooking();
    expect(await screen.findByText(/hasta 24 horas antes/)).toBeInTheDocument();
  });
});
