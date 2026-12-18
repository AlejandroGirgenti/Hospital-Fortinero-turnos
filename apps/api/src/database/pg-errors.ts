export const EXCLUSION_VIOLATION = "23P01";
export const CHECK_VIOLATION = "23514";
export const UNIQUE_VIOLATION = "23505";

export interface PgErrorInfo {
  code?: string;
  /** Nombre de la restricción que se violó, si PostgreSQL lo informa. */
  constraint?: string;
}

/** Extrae el error de PostgreSQL aunque Drizzle lo haya envuelto en otro error. */
export function getPgError(error: unknown): PgErrorInfo {
  let current: unknown = error;
  while (typeof current === "object" && current !== null) {
    const { code, constraint, cause } = current as {
      code?: unknown;
      constraint?: unknown;
      cause?: unknown;
    };
    if (typeof code === "string" && /^[0-9A-Z]{5}$/.test(code)) {
      return { code, constraint: typeof constraint === "string" ? constraint : undefined };
    }
    current = cause;
  }
  return {};
}
