import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mockApi } from "../../test/mock-api";
import { PATIENT } from "../../test/fixtures";
import { renderRoutes } from "../../test/render";
import { LoginPage } from "./LoginPage";
import { RequireAuth } from "./RequireAuth";

afterEach(() => {
  vi.unstubAllGlobals();
});

const routes = [
  { path: "/ingresar", element: <LoginPage /> },
  {
    element: <RequireAuth />,
    children: [{ path: "/mis-turnos", element: <h1>Pantalla privada</h1> }],
  },
  { path: "/", element: <h1>Inicio</h1> },
];

const noSession = () => ({ status: 401, body: { message: "No autorizado." } });

describe("RequireAuth", () => {
  it("sin sesión redirige al login", async () => {
    mockApi({
      "GET /api/v1/auth/me": noSession,
      "POST /api/v1/auth/refresh": () => ({ status: 401 }),
    });
    const { router } = renderRoutes(routes, "/mis-turnos");
    expect(await screen.findByRole("heading", { name: "Ingresar" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/ingresar");
  });

  it("con sesión muestra la pantalla privada", async () => {
    mockApi({ "GET /api/v1/auth/me": () => ({ body: { user: PATIENT } }) });
    renderRoutes(routes, "/mis-turnos");
    expect(await screen.findByRole("heading", { name: "Pantalla privada" })).toBeInTheDocument();
  });
});

describe("LoginPage", () => {
  it("inicia sesión como paciente y vuelve a la pantalla que se quería abrir", async () => {
    const user = userEvent.setup();
    const { calls } = mockApi({
      "GET /api/v1/auth/me": noSession,
      "POST /api/v1/auth/refresh": () => ({ status: 401 }),
      "POST /api/v1/auth/login": () => ({ body: { user: PATIENT } }),
    });
    const { router } = renderRoutes(routes, "/mis-turnos");

    await user.type(await screen.findByLabelText("Correo electrónico"), "paciente@example.com");
    await user.type(screen.getByLabelText("Contraseña"), "una-clave");
    await user.click(screen.getByRole("button", { name: "Ingresar" }));

    expect(await screen.findByRole("heading", { name: "Pantalla privada" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/mis-turnos");
    // El portal siempre se identifica como "portal": así la API rechaza al personal.
    expect(calls.find((call) => call.path === "/api/v1/auth/login")?.body).toEqual({
      email: "paciente@example.com",
      password: "una-clave",
      app: "portal",
    });
  });

  it("muestra el error genérico de la API sin revelar si el correo existe", async () => {
    const user = userEvent.setup();
    mockApi({
      "GET /api/v1/auth/me": noSession,
      "POST /api/v1/auth/refresh": () => ({ status: 401 }),
      "POST /api/v1/auth/login": () => ({
        status: 401,
        body: { message: "Credenciales inválidas." },
      }),
    });
    renderRoutes(routes, "/ingresar");
    await user.type(await screen.findByLabelText("Correo electrónico"), "alguien@example.com");
    await user.type(screen.getByLabelText("Contraseña"), "mala");
    await user.click(screen.getByRole("button", { name: "Ingresar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Credenciales inválidas.");
  });

  it("explica el límite de intentos cuando la API responde 429", async () => {
    const user = userEvent.setup();
    mockApi({
      "GET /api/v1/auth/me": noSession,
      "POST /api/v1/auth/refresh": () => ({ status: 401 }),
      "POST /api/v1/auth/login": () => ({ status: 429, body: { message: "ThrottlerException" } }),
    });
    renderRoutes(routes, "/ingresar");
    await user.type(await screen.findByLabelText("Correo electrónico"), "alguien@example.com");
    await user.type(screen.getByLabelText("Contraseña"), "x");
    await user.click(screen.getByRole("button", { name: "Ingresar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/demasiados intentos/i);
  });

  it("valida los campos antes de llamar a la API", async () => {
    const user = userEvent.setup();
    const { calls } = mockApi({
      "GET /api/v1/auth/me": noSession,
      "POST /api/v1/auth/refresh": () => ({ status: 401 }),
    });
    renderRoutes(routes, "/ingresar");
    await user.click(await screen.findByRole("button", { name: "Ingresar" }));
    expect(screen.getByText("Ingresá un correo válido.")).toBeInTheDocument();
    expect(screen.getByText("Ingresá tu contraseña.")).toBeInTheDocument();
    expect(calls.some((call) => call.path === "/api/v1/auth/login")).toBe(false);
  });

  it("ignora un destino de retorno externo", async () => {
    const user = userEvent.setup();
    mockApi({
      "GET /api/v1/auth/me": noSession,
      "POST /api/v1/auth/refresh": () => ({ status: 401 }),
      "POST /api/v1/auth/login": () => ({ body: { user: PATIENT } }),
    });
    const { router } = renderRoutes(
      [
        { path: "/ingresar", element: <LoginPage /> },
        { path: "/", element: <h1>Inicio</h1> },
      ],
      "/ingresar",
    );
    await router.navigate("/ingresar", { state: { from: "//sitio-malo.example" } });
    await user.type(await screen.findByLabelText("Correo electrónico"), "paciente@example.com");
    await user.type(screen.getByLabelText("Contraseña"), "x");
    await user.click(screen.getByRole("button", { name: "Ingresar" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
  });
});
