import { describe, expect, it } from "vitest";
import { loadEnv } from "./env";

const valid = {
  DATABASE_URL: "postgresql://user:pass@localhost:5432/db",
  REDIS_URL: "redis://localhost:6379",
  JWT_SECRET: "dev-secreto-de-prueba-con-mas-de-32-caracteres",
};

describe("loadEnv", () => {
  it("aplica valores por defecto", () => {
    const env = loadEnv(valid);
    expect(env.PORT).toBe(3000);
    expect(env.NODE_ENV).toBe("development");
    expect(env.TRUST_PROXY).toBe(0);
    expect(env.CORS_ORIGINS).toEqual(["http://localhost:5173", "http://localhost:5174"]);
  });

  it("convierte el puerto a número y separa los orígenes", () => {
    const env = loadEnv({ ...valid, PORT: "4010", CORS_ORIGINS: "https://a.test, https://b.test" });
    expect(env.PORT).toBe(4010);
    expect(env.CORS_ORIGINS).toEqual(["https://a.test", "https://b.test"]);
  });

  it("falla y nombra las variables que faltan", () => {
    expect(() => loadEnv({})).toThrowError(
      /Configuración inválida[\s\S]*DATABASE_URL[\s\S]*REDIS_URL[\s\S]*JWT_SECRET/,
    );
  });

  it("rechaza un puerto fuera de rango", () => {
    expect(() => loadEnv({ ...valid, PORT: "70000" })).toThrowError(/PORT/);
  });

  it("rechaza un secreto JWT corto", () => {
    expect(() => loadEnv({ ...valid, JWT_SECRET: "corto" })).toThrowError(/JWT_SECRET/);
  });

  it("en producción rechaza el secreto de desarrollo", () => {
    expect(() => loadEnv({ ...valid, NODE_ENV: "production" })).toThrowError(
      /JWT_SECRET.*producción/,
    );
    const prod = loadEnv({
      ...valid,
      NODE_ENV: "production",
      JWT_SECRET: "x".repeat(48),
    });
    expect(prod.NODE_ENV).toBe("production");
  });
});
