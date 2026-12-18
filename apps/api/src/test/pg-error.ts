import { getPgError } from "../database/pg-errors";

export { CHECK_VIOLATION, EXCLUSION_VIOLATION, UNIQUE_VIOLATION } from "../database/pg-errors";

/** Código SQLSTATE de un error de PostgreSQL, aunque Drizzle lo envuelva en otro error. */
export const pgErrorCode = (error: unknown): string | undefined => getPgError(error).code;
