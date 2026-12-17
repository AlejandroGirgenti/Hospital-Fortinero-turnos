import { Controller, Get, Post, type INestApplication } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { eq } from "drizzle-orm";
import type { Server } from "node:http";
import request, { type Response } from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { auditLog, refreshTokens, users } from "../database/schema";
import type { Database } from "../database/database.module";
import {
  TEST_ORIGIN,
  TEST_PASSWORD,
  createTestApp,
  createUser,
  getDb,
  hasDatabase,
  resetDatabase,
} from "../test/test-app";
import { ACCESS_COOKIE, JWT_AUDIENCE, JWT_ISSUER, REFRESH_COOKIE } from "./auth.constants";
import { Public, RequirePermission } from "./auth.decorators";

/** Rutas que solo existen en las pruebas, para comprobar los guards globales. */
@Controller("probe")
class ProbeController {
  @Get("private")
  privateRoute() {
    return { ok: true };
  }

  @Public()
  @Get("public")
  publicRoute() {
    return { ok: true };
  }

  @Post("reschedule")
  @RequirePermission("appointment:reschedule")
  reschedule() {
    return { ok: true };
  }
}

const cookieHeaders = (response: Response): string[] => {
  const header = response.headers["set-cookie"] as string[] | string | undefined;
  return Array.isArray(header) ? header : header ? [header] : [];
};
const cookieLine = (response: Response, name: string) =>
  cookieHeaders(response).find((line) => line.startsWith(`${name}=`));
const cookieValue = (response: Response, name: string) =>
  cookieLine(response, name)
    ?.split(";")[0]
    ?.slice(name.length + 1);

const portalLogin = { email: "paciente@example.com", password: TEST_PASSWORD, app: "portal" };

describe.skipIf(!hasDatabase())("autenticación y permisos", () => {
  let app: INestApplication;
  let db: Database;
  // Cada prueba arranca su propia app: el límite de peticiones se cuenta por instancia.
  const server = () => app.getHttpServer() as Server;
  const login = (body: object, origin?: string) => {
    const req = request(server()).post("/api/v1/auth/login");
    if (origin) void req.set("Origin", origin);
    return req.send(body);
  };

  beforeEach(async () => {
    app = await createTestApp({ controllers: [ProbeController] });
    db = getDb(app);
    await resetDatabase(db);
    await createUser(db, { email: "paciente@example.com", role: "patient", fullName: "Camila" });
    await createUser(db, { email: "recepcion@example.com", role: "receptionist" });
    await createUser(db, { email: "medica@example.com", role: "practitioner" });
  });
  afterEach(async () => {
    await app.close();
  });

  describe("inicio de sesión", () => {
    it("entrega la sesión en cookies HttpOnly y no en el cuerpo", async () => {
      const response = await login(portalLogin).expect(200);

      expect(response.body).toMatchObject({
        user: { email: "paciente@example.com", role: "patient" },
      });
      expect(JSON.stringify(response.body)).not.toMatch(/token|hash|password/i);

      const access = cookieLine(response, ACCESS_COOKIE) ?? "";
      const refresh = cookieLine(response, REFRESH_COOKIE) ?? "";
      expect(access).toMatch(/HttpOnly/i);
      expect(access).toMatch(/SameSite=Lax/i);
      expect(refresh).toMatch(/HttpOnly/i);
      expect(refresh).toMatch(/SameSite=Strict/i);
      expect(refresh).toMatch(/Path=\/api\/v1\/auth/);
    });

    it("no guarda el token de renovación: solo su hash", async () => {
      const response = await login(portalLogin).expect(200);
      const raw = cookieValue(response, REFRESH_COOKIE);
      const rows = await db.select().from(refreshTokens);
      expect(rows).toHaveLength(1);
      expect(rows[0]!.tokenHash).not.toBe(raw);
      expect(rows[0]!.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    });

    it("responde igual ante contraseña incorrecta y correo inexistente", async () => {
      const wrongPassword = await login({ ...portalLogin, password: "otra" }).expect(401);
      const unknownUser = await login({ ...portalLogin, email: "nadie@example.com" }).expect(401);
      expect(unknownUser.body).toEqual(wrongPassword.body);
      expect(cookieHeaders(wrongPassword)).toHaveLength(0);
    });

    it("no deja entrar a un rol a la aplicación equivocada", async () => {
      // Con la contraseña correcta, pero desde la app que no le corresponde.
      await login({ ...portalLogin, app: "console" }).expect(401);
      await login({
        email: "recepcion@example.com",
        password: TEST_PASSWORD,
        app: "portal",
      }).expect(401);
      await login({
        email: "recepcion@example.com",
        password: TEST_PASSWORD,
        app: "console",
      }).expect(200);
    });

    it("rechaza cuentas desactivadas", async () => {
      await db.update(users).set({ active: false }).where(eq(users.email, "paciente@example.com"));
      await login(portalLogin).expect(401);
    });

    it("valida el cuerpo con el esquema compartido", async () => {
      const response = await login({ email: "no-es-correo", password: "x" }).expect(400);
      expect(JSON.stringify(response.body)).toContain("app");
    });

    it("bloquea la cuenta tras 5 intentos fallidos, aunque luego la clave sea correcta", async () => {
      for (let i = 0; i < 5; i++) {
        await login({ ...portalLogin, password: "mal" }).expect(401);
      }
      await login(portalLogin).expect(401);

      const [row] = await db.select().from(users).where(eq(users.email, "paciente@example.com"));
      expect(row!.lockedUntil!.getTime()).toBeGreaterThan(Date.now());

      // Pasado el bloqueo, vuelve a funcionar y el contador se reinicia.
      await db
        .update(users)
        .set({ lockedUntil: new Date(Date.now() - 1000) })
        .where(eq(users.email, "paciente@example.com"));
      await login(portalLogin).expect(200);
      const [after] = await db.select().from(users).where(eq(users.email, "paciente@example.com"));
      expect(after!.failedLoginCount).toBe(0);
      expect(after!.lockedUntil).toBeNull();
    });

    it("limita la cantidad de intentos por IP (429)", async () => {
      const statuses: number[] = [];
      for (let i = 0; i < 11; i++) {
        statuses.push((await login({ ...portalLogin, email: `x${i}@example.com` })).status);
      }
      expect(statuses.slice(0, 10).every((status) => status === 401)).toBe(true);
      expect(statuses[10]).toBe(429);
    });

    it("rechaza peticiones que cambian datos desde un origen no permitido (CSRF)", async () => {
      await login(portalLogin, "https://sitio-malicioso.test").expect(403);
      await login(portalLogin, TEST_ORIGIN).expect(200);
    });

    it("deja registro de auditoría sin datos sensibles", async () => {
      await login({ ...portalLogin, password: "mal" }).expect(401);
      await login(portalLogin).expect(200);
      const rows = await db.select().from(auditLog);
      expect(rows.map((row) => row.action).sort()).toEqual([
        "auth.login.failure",
        "auth.login.success",
      ]);
      expect(JSON.stringify(rows)).not.toContain(TEST_PASSWORD);
      expect(JSON.stringify(rows)).not.toContain('mal"');
    });
  });

  describe("sesión y guards", () => {
    it("las rutas son privadas por defecto y las marcadas como públicas no piden sesión", async () => {
      await request(server()).get("/api/v1/probe/private").expect(401);
      await request(server()).get("/api/v1/probe/public").expect(200);
      await request(server()).get("/api/v1/auth/me").expect(401);
    });

    it("con sesión se accede a las rutas privadas y a /auth/me", async () => {
      const agent = request.agent(server());
      await agent.post("/api/v1/auth/login").send(portalLogin).expect(200);
      await agent.get("/api/v1/probe/private").expect(200);
      const me = await agent.get("/api/v1/auth/me").expect(200);
      expect((me.body as { user: object }).user).toMatchObject({
        email: "paciente@example.com",
        role: "patient",
      });
    });

    it("rechaza tokens firmados con otra clave, de otra audiencia o sin firma", async () => {
      const [user] = await db.select().from(users).where(eq(users.email, "paciente@example.com"));
      const claims = { sub: user!.id, role: "admin" };

      const forged = new JwtService({ secret: "otra-clave-distinta-de-la-real-12345678" }).sign(
        claims,
        { issuer: JWT_ISSUER, audience: JWT_AUDIENCE },
      );
      const wrongAudience = new JwtService({
        secret: "dev-secreto-solo-para-pruebas-automaticas",
      }).sign(claims, { issuer: JWT_ISSUER, audience: "otro-sitio" });
      const b64 = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
      const unsigned = `${b64({ alg: "none", typ: "JWT" })}.${b64(claims)}.`;

      for (const token of [forged, wrongAudience, unsigned, "basura"]) {
        await request(server())
          .get("/api/v1/probe/private")
          .set("Cookie", `${ACCESS_COOKIE}=${token}`)
          .expect(401);
      }
    });

    it("aplica los permisos por rol", async () => {
      const asPatient = request.agent(server());
      await asPatient.post("/api/v1/auth/login").send(portalLogin).expect(200);
      await asPatient.post("/api/v1/probe/reschedule").expect(403);

      const asPractitioner = request.agent(server());
      await asPractitioner
        .post("/api/v1/auth/login")
        .send({ email: "medica@example.com", password: TEST_PASSWORD, app: "console" })
        .expect(200);
      await asPractitioner.post("/api/v1/probe/reschedule").expect(403);

      const asReceptionist = request.agent(server());
      await asReceptionist
        .post("/api/v1/auth/login")
        .send({ email: "recepcion@example.com", password: TEST_PASSWORD, app: "console" })
        .expect(200);
      // 201: un POST que crea; lo importante es que el guard lo deja pasar.
      await asReceptionist.post("/api/v1/probe/reschedule").expect(201);

      await request(server()).post("/api/v1/probe/reschedule").expect(401);
    });
  });

  describe("renovación y cierre de sesión", () => {
    const refreshWith = (rawToken: string) =>
      request(server()).post("/api/v1/auth/refresh").set("Cookie", `${REFRESH_COOKIE}=${rawToken}`);

    it("rota el token de renovación en cada uso", async () => {
      const first = await login(portalLogin).expect(200);
      const original = cookieValue(first, REFRESH_COOKIE)!;

      const renewed = await refreshWith(original).expect(200);
      const next = cookieValue(renewed, REFRESH_COOKIE)!;
      expect(next).not.toBe(original);
      expect(cookieValue(renewed, ACCESS_COOKIE)).toBeTruthy();
      await refreshWith(next).expect(200);
    });

    it("si se reutiliza un token ya usado, revoca toda la sesión", async () => {
      const first = await login(portalLogin).expect(200);
      const original = cookieValue(first, REFRESH_COOKIE)!;
      const renewed = await refreshWith(original).expect(200);
      const legitimate = cookieValue(renewed, REFRESH_COOKIE)!;

      // Alguien presenta el token viejo (robado): se rechaza…
      await refreshWith(original).expect(401);
      // …y el token nuevo, que era legítimo, también deja de servir.
      await refreshWith(legitimate).expect(401);

      const rows = await db.select().from(auditLog);
      expect(rows.some((row) => row.action === "auth.refresh.reuse-detected")).toBe(true);
    });

    it("no renueva sesiones vencidas ni sin token", async () => {
      await request(server()).post("/api/v1/auth/refresh").expect(401);
      const first = await login(portalLogin).expect(200);
      await db.update(refreshTokens).set({ expiresAt: new Date(Date.now() - 1000) });
      await refreshWith(cookieValue(first, REFRESH_COOKIE)!).expect(401);
    });

    it("la renovación no extiende el vencimiento de la sesión", async () => {
      const first = await login(portalLogin).expect(200);
      const [before] = await db.select().from(refreshTokens);
      await refreshWith(cookieValue(first, REFRESH_COOKIE)!).expect(200);
      const rows = await db.select().from(refreshTokens);
      expect(rows).toHaveLength(2);
      expect(rows.every((row) => row.expiresAt.getTime() === before!.expiresAt.getTime())).toBe(
        true,
      );
    });

    it("la sesión del personal dura menos que la del paciente", async () => {
      await login(portalLogin).expect(200);
      await login({
        email: "recepcion@example.com",
        password: TEST_PASSWORD,
        app: "console",
      }).expect(200);
      const rows = await db.select().from(refreshTokens);
      const hours = rows
        .map((row) => (row.expiresAt.getTime() - Date.now()) / 3_600_000)
        .sort((a, b) => a - b);
      expect(hours[0]).toBeGreaterThan(11);
      expect(hours[0]).toBeLessThanOrEqual(12);
      expect(hours[1]).toBeGreaterThan(160);
    });

    it("cerrar sesión invalida el token y es idempotente", async () => {
      const first = await login(portalLogin).expect(200);
      const raw = cookieValue(first, REFRESH_COOKIE)!;

      const out = await request(server())
        .post("/api/v1/auth/logout")
        .set("Cookie", `${REFRESH_COOKIE}=${raw}`)
        .expect(204);
      expect(cookieLine(out, ACCESS_COOKIE)).toMatch(/Expires=Thu, 01 Jan 1970/);

      await refreshWith(raw).expect(401);
      await request(server()).post("/api/v1/auth/logout").expect(204);
    });
  });
});
