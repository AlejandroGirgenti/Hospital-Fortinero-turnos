import type { Role } from "@fortinero/schemas";

export const ACCESS_COOKIE = "fortinero_at";
export const REFRESH_COOKIE = "fortinero_rt";
/** El token de renovación solo viaja hacia los endpoints de autenticación. */
export const REFRESH_COOKIE_PATH = "/api/v1/auth";

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
export const JWT_ISSUER = "fortinero-api";
export const JWT_AUDIENCE = "fortinero-web";

const HOUR_MS = 60 * 60 * 1000;

/** Duración máxima de una sesión (no se extiende al renovar): el personal, un turno de trabajo. */
export function sessionLifetimeMs(role: Role): number {
  return role === "patient" ? 7 * 24 * HOUR_MS : 12 * HOUR_MS;
}

/** Tras tantos intentos fallidos seguidos, la cuenta se bloquea un rato. */
export const MAX_FAILED_LOGINS = 5;
export const LOCKOUT_MINUTES = 15;

/** Límite por IP para el inicio de sesión (además del bloqueo por cuenta). */
export const LOGIN_RATE_LIMIT = { limit: 10, ttl: 60_000 } as const;
