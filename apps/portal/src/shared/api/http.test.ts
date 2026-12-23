import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { mockApi } from "../../test/mock-api";
import { ApiError, getJson, postJson } from "./http";

const schema = z.object({ ok: z.boolean() });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("cliente HTTP", () => {
  it("convierte el cuerpo de error de la API en ApiError con estado y código", async () => {
    mockApi({
      "POST /api/v1/appointments": () => ({
        status: 409,
        body: { message: "Ese horario ya no está disponible.", code: "slot-taken" },
      }),
    });
    const error = await postJson("/api/v1/appointments", {}, schema).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 409,
      code: "slot-taken",
      message: "Ese horario ya no está disponible.",
    });
  });

  it("ante un 401 renueva la sesión una vez y repite la llamada", async () => {
    const { calls } = mockApi({
      "GET /api/v1/things": [() => ({ status: 401, body: {} }), () => ({ body: { ok: true } })],
      "POST /api/v1/auth/refresh": () => ({ body: { user: {} } }),
    });
    await expect(getJson("/api/v1/things", schema)).resolves.toEqual({ ok: true });
    expect(calls.map((call) => `${call.method} ${call.path}`)).toEqual([
      "GET /api/v1/things",
      "POST /api/v1/auth/refresh",
      "GET /api/v1/things",
    ]);
  });

  it("si varias llamadas reciben 401 a la vez, comparten una sola renovación", async () => {
    const { calls } = mockApi({
      "GET /api/v1/a": [() => ({ status: 401 }), () => ({ body: { ok: true } })],
      "GET /api/v1/b": [() => ({ status: 401 }), () => ({ body: { ok: true } })],
      "POST /api/v1/auth/refresh": () => ({ body: {} }),
    });
    await Promise.all([getJson("/api/v1/a", schema), getJson("/api/v1/b", schema)]);
    expect(calls.filter((call) => call.path === "/api/v1/auth/refresh")).toHaveLength(1);
  });

  it("si la renovación falla, devuelve el 401 y no insiste", async () => {
    const { calls } = mockApi({
      "GET /api/v1/things": () => ({ status: 401, body: { message: "No autorizado." } }),
      "POST /api/v1/auth/refresh": () => ({ status: 401 }),
    });
    await expect(getJson("/api/v1/things", schema)).rejects.toMatchObject({ status: 401 });
    expect(calls).toHaveLength(2);
  });

  it("no intenta renovar la sesión cuando falla el login: son credenciales incorrectas", async () => {
    const { calls } = mockApi({
      "POST /api/v1/auth/login": () => ({
        status: 401,
        body: { message: "Credenciales inválidas." },
      }),
    });
    await expect(postJson("/api/v1/auth/login", {}, schema)).rejects.toMatchObject({
      status: 401,
      message: "Credenciales inválidas.",
    });
    expect(calls).toHaveLength(1);
  });

  it("rechaza una respuesta que no cumple el contrato", async () => {
    mockApi({ "GET /api/v1/things": () => ({ body: { ok: "sí" } }) });
    await expect(getJson("/api/v1/things", schema)).rejects.toThrow();
  });

  it("un fallo de red se informa con un mensaje claro", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new TypeError("Failed to fetch"))),
    );
    await expect(getJson("/api/v1/things", schema)).rejects.toMatchObject({
      message: expect.stringContaining("No pudimos conectarnos") as string,
    });
  });
});
