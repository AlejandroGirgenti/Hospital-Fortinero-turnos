/** Código SQLSTATE de un error de PostgreSQL, aunque Drizzle lo envuelva en otro error. */
export function pgErrorCode(error: unknown): string | undefined {
  let current: unknown = error;
  while (typeof current === "object" && current !== null) {
    const { code, cause } = current as { code?: unknown; cause?: unknown };
    if (typeof code === "string" && /^[0-9A-Z]{5}$/.test(code)) return code;
    current = cause;
  }
  return undefined;
}

export const EXCLUSION_VIOLATION = "23P01";
export const CHECK_VIOLATION = "23514";
export const UNIQUE_VIOLATION = "23505";
