import { Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { canUseApp, type App, type SessionUser } from "@fortinero/schemas";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { and, eq, isNull, sql } from "drizzle-orm";
import { AuditService } from "../audit/audit.service";
import { DB, type Database } from "../database/database.module";
import { refreshTokens, users } from "../database/schema";
import { LOCKOUT_MINUTES, MAX_FAILED_LOGINS, sessionLifetimeMs } from "./auth.constants";
import type { AccessTokenPayload } from "./auth.types";
import { hashPassword, needsRehash, verifyAgainstDummy, verifyPassword } from "./password-hasher";

type UserRow = typeof users.$inferSelect;

export interface IssuedSession {
  user: SessionUser;
  accessToken: string;
  refreshToken: string;
  refreshMaxAgeMs: number;
}

/** Mensaje único para cualquier fallo de inicio de sesión: no revela cuál fue el motivo. */
const INVALID_CREDENTIALS = "Credenciales inválidas.";

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

function toSessionUser(user: UserRow): SessionUser {
  return { id: user.id, email: user.email, fullName: user.fullName, role: user.role };
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly jwt: JwtService,
    private readonly audit: AuditService,
  ) {}

  async login(email: string, password: string, app: App): Promise<IssuedSession> {
    const [found] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, email.trim().toLowerCase()))
      .limit(1);

    if (!found) {
      await verifyAgainstDummy(password);
      await this.audit.record({ action: "auth.login.failure", metadata: { reason: "unknown" } });
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    const user = await this.clearExpiredLock(found);
    const locked = user.lockedUntil !== null && user.lockedUntil > new Date();
    // Se verifica igual aunque esté bloqueada, para que el tiempo de respuesta no lo delate.
    const passwordOk = await verifyPassword(password, user.passwordHash);

    if (locked) {
      await this.audit.record({
        actorUserId: user.id,
        action: "auth.login.failure",
        metadata: { reason: "locked" },
      });
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    if (!passwordOk) {
      await this.registerFailure(user.id);
      await this.audit.record({
        actorUserId: user.id,
        action: "auth.login.failure",
        metadata: { reason: "bad-password" },
      });
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    if (!user.active || !canUseApp(user.role, app)) {
      await this.audit.record({
        actorUserId: user.id,
        action: "auth.login.failure",
        metadata: { reason: user.active ? "wrong-app" : "inactive", app },
      });
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    await this.db
      .update(users)
      .set({
        failedLoginCount: 0,
        lockedUntil: null,
        // Si los parámetros de hashing se endurecieron, se actualiza el hash al iniciar sesión.
        ...(needsRehash(user.passwordHash) ? { passwordHash: await hashPassword(password) } : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id));

    const session = await this.issueSession(
      user,
      randomUUID(),
      Date.now() + sessionLifetimeMs(user.role),
    );
    await this.audit.record({
      actorUserId: user.id,
      action: "auth.login.success",
      metadata: { app },
    });
    return session;
  }

  /**
   * Cambia el token de renovación por uno nuevo. Cada token sirve una sola vez:
   * si alguien presenta uno ya usado, se asume robo y se revoca toda la sesión.
   */
  async refresh(rawToken: string | undefined): Promise<IssuedSession> {
    if (!rawToken) throw new UnauthorizedException("Sesión inválida o vencida.");

    const [row] = await this.db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, sha256(rawToken)))
      .limit(1);
    if (!row) throw new UnauthorizedException("Sesión inválida o vencida.");

    if (row.revokedAt) {
      await this.revokeFamily(row.familyId);
      await this.audit.record({
        actorUserId: row.userId,
        action: "auth.refresh.reuse-detected",
        entity: "refresh_token",
        entityId: row.id,
      });
      throw new UnauthorizedException("Sesión inválida o vencida.");
    }
    if (row.expiresAt <= new Date()) throw new UnauthorizedException("Sesión inválida o vencida.");

    const [user] = await this.db.select().from(users).where(eq(users.id, row.userId)).limit(1);
    if (!user?.active) {
      await this.revokeFamily(row.familyId);
      throw new UnauthorizedException("Sesión inválida o vencida.");
    }

    // Revocar con condición hace atómico el "usar una sola vez": si dos solicitudes
    // presentan el mismo token a la vez, solo una lo consigue.
    const revoked = await this.db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(and(eq(refreshTokens.id, row.id), isNull(refreshTokens.revokedAt)))
      .returning({ id: refreshTokens.id });
    if (revoked.length === 0) {
      await this.revokeFamily(row.familyId);
      throw new UnauthorizedException("Sesión inválida o vencida.");
    }

    // La sesión conserva su vencimiento original: renovar no la extiende indefinidamente.
    return this.issueSession(user, row.familyId, row.expiresAt.getTime());
  }

  async logout(rawToken: string | undefined): Promise<void> {
    if (!rawToken) return;
    const [row] = await this.db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, sha256(rawToken)))
      .limit(1);
    if (!row) return;
    await this.revokeFamily(row.familyId);
    await this.audit.record({ actorUserId: row.userId, action: "auth.logout" });
  }

  async me(userId: string): Promise<SessionUser> {
    const [user] = await this.db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user?.active) throw new UnauthorizedException("Sesión inválida o vencida.");
    return toSessionUser(user);
  }

  private async issueSession(
    user: UserRow,
    familyId: string,
    expiresAtMs: number,
  ): Promise<IssuedSession> {
    const refreshToken = randomBytes(32).toString("base64url");
    await this.db.insert(refreshTokens).values({
      userId: user.id,
      familyId,
      tokenHash: sha256(refreshToken),
      expiresAt: new Date(expiresAtMs),
    });

    const payload: AccessTokenPayload = { sub: user.id, role: user.role };
    return {
      user: toSessionUser(user),
      accessToken: await this.jwt.signAsync(payload),
      refreshToken,
      refreshMaxAgeMs: Math.max(expiresAtMs - Date.now(), 0),
    };
  }

  private async revokeFamily(familyId: string): Promise<void> {
    await this.db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(and(eq(refreshTokens.familyId, familyId), isNull(refreshTokens.revokedAt)));
  }

  /** Pasado el bloqueo, el contador vuelve a cero. */
  private async clearExpiredLock(user: UserRow): Promise<UserRow> {
    if (!user.lockedUntil || user.lockedUntil > new Date()) return user;
    await this.db
      .update(users)
      .set({ failedLoginCount: 0, lockedUntil: null })
      .where(eq(users.id, user.id));
    return { ...user, failedLoginCount: 0, lockedUntil: null };
  }

  /** Suma el fallo y, al llegar al límite, bloquea; todo en una sola sentencia atómica. */
  private async registerFailure(userId: string): Promise<void> {
    await this.db
      .update(users)
      .set({
        failedLoginCount: sql`${users.failedLoginCount} + 1`,
        lockedUntil: sql`case when ${users.failedLoginCount} + 1 >= ${MAX_FAILED_LOGINS}
          then now() + make_interval(mins => ${LOCKOUT_MINUTES})
          else ${users.lockedUntil} end`,
      })
      .where(eq(users.id, userId));
  }
}
