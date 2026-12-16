import type { Server } from "node:http";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { PATIENT_CANCELLATION_WINDOW_HOURS, policiesSchema } from "@fortinero/schemas";
import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import { AppModule } from "./app.module";
import { configureApp } from "./configure-app";

async function createApp(nodeEnv: "development" | "production" = "development") {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication();
  configureApp(app, { NODE_ENV: nodeEnv, CORS_ORIGINS: ["http://localhost:5173"] });
  await app.init();
  return app;
}

describe("API", () => {
  let app: INestApplication;
  // `getHttpServer()` devuelve `any`; se tipa una sola vez.
  const server = () => app.getHttpServer() as Server;

  afterEach(async () => {
    await app.close();
  });

  it("GET /health responde ok, sin prefijo", async () => {
    app = await createApp();
    const response = await request(server()).get("/health").expect(200);
    expect(response.body).toMatchObject({ status: "ok" });
  });

  it("GET /api/v1/policies devuelve la ventana de cancelación compartida", async () => {
    app = await createApp();
    const response = await request(server()).get("/api/v1/policies").expect(200);
    expect(policiesSchema.parse(response.body).patientCancellationWindowHours).toBe(
      PATIENT_CANCELLATION_WINDOW_HOURS,
    );
  });

  it("las rutas de negocio no existen sin el prefijo de versión", async () => {
    app = await createApp();
    await request(server()).get("/policies").expect(404);
  });

  it("agrega cabeceras de seguridad (helmet)", async () => {
    app = await createApp();
    const response = await request(server()).get("/health");
    expect(response.headers["x-content-type-options"]).toBe("nosniff");
  });

  it("permite CORS solo para los orígenes configurados", async () => {
    app = await createApp();
    const allowed = await request(server()).get("/health").set("Origin", "http://localhost:5173");
    expect(allowed.headers["access-control-allow-origin"]).toBe("http://localhost:5173");

    const denied = await request(server())
      .get("/health")
      .set("Origin", "https://sitio-malicioso.test");
    expect(denied.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("publica la documentación OpenAPI en desarrollo", async () => {
    app = await createApp("development");
    await request(server()).get("/docs").expect(200);
  });

  it("no publica la documentación en producción", async () => {
    app = await createApp("production");
    await request(server()).get("/docs").expect(404);
  });
});
