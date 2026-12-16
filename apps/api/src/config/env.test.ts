import { describe, expect, it } from "vitest";
import { loadEnv } from "./env";

const valid = {
  DATABASE_URL: "postgresql://user:pass@localhost:5432/db",
  REDIS_URL: "redis://localhost:6379",
};

describe("loadEnv", () => {
  it("aplica valores por defecto", () => {
    const env = loadEnv(valid);
    expect(env.PORT).toBe(3000);
    expect(env.NODE_ENV).toBe("development");
    expect(env.CORS_ORIGINS).toEqual(["http://localhost:5173", "http://localhost:5174"]);
  });

  it("convierte el puerto a número y separa los orígenes", () => {
    const env = loadEnv({ ...valid, PORT: "4010", CORS_ORIGINS: "https://a.test, https://b.test" });
    expect(env.PORT).toBe(4010);
    expect(env.CORS_ORIGINS).toEqual(["https://a.test", "https://b.test"]);
  });

  it("falla y nombra las variables que faltan", () => {
    expect(() => loadEnv({})).toThrowError(
      /Configuración inválida[\s\S]*DATABASE_URL[\s\S]*REDIS_URL/,
    );
  });

  it("rechaza un puerto fuera de rango", () => {
    expect(() => loadEnv({ ...valid, PORT: "70000" })).toThrowError(/PORT/);
  });
});
