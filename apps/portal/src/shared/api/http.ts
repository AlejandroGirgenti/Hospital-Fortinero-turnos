import type { ZodType } from "zod";

/** Error de red o de la API, con el estado HTTP y el `code` estable cuando los hay. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    /** Código de regla de negocio (por ejemplo `slot-taken`): se usa en vez del texto. */
    readonly code?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const AUTH_PATH = "/api/v1/auth/";
const REFRESH_PATH = `${AUTH_PATH}refresh`;
/** En estas rutas un 401 es una respuesta normal: no tiene sentido renovar la sesión. */
const NO_REFRESH_PATHS = [`${AUTH_PATH}login`, REFRESH_PATH, `${AUTH_PATH}logout`];

let refreshing: Promise<boolean> | null = null;

/**
 * El token de acceso dura 15 minutos. Si varias llamadas reciben 401 a la vez,
 * comparten una sola renovación: la rotación del token de refresco no admite
 * dos usos del mismo valor (se tomaría como un robo y se cerraría la sesión).
 */
function refreshSession(): Promise<boolean> {
  refreshing ??= fetch(REFRESH_PATH, { method: "POST", headers: { Accept: "application/json" } })
    .then((response) => response.ok)
    .catch(() => false)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

async function toApiError(response: Response): Promise<ApiError> {
  let message = `La API respondió ${response.status}.`;
  let code: string | undefined;
  try {
    const body = (await response.json()) as { message?: unknown; code?: unknown };
    if (typeof body.message === "string") message = body.message;
    if (typeof body.code === "string") code = body.code;
  } catch {
    // Cuerpo vacío o que no es JSON: queda el mensaje genérico.
  }
  return new ApiError(message, response.status, code);
}

async function send(method: "GET" | "POST", path: string, body?: unknown): Promise<Response> {
  const init: RequestInit = {
    method,
    headers: {
      Accept: "application/json",
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  };

  let response: Response;
  try {
    response = await fetch(path, init);
    if (response.status === 401 && !NO_REFRESH_PATHS.includes(path) && (await refreshSession())) {
      response = await fetch(path, init);
    }
  } catch {
    throw new ApiError("No pudimos conectarnos. Revisá tu conexión e intentá de nuevo.");
  }
  if (!response.ok) throw await toApiError(response);
  return response;
}

/** GET que valida la respuesta con un esquema compartido: lo que no cumple el contrato no entra. */
export async function getJson<T>(path: string, schema: ZodType<T>): Promise<T> {
  const response = await send("GET", path);
  return schema.parse(await response.json());
}

/** POST con cuerpo JSON; la respuesta también se valida con el esquema compartido. */
export async function postJson<T>(path: string, body: unknown, schema: ZodType<T>): Promise<T> {
  const response = await send("POST", path, body);
  return schema.parse(await response.json());
}

/** POST sin cuerpo de respuesta (por ejemplo, cerrar sesión: 204). */
export async function postEmpty(path: string, body?: unknown): Promise<void> {
  await send("POST", path, body);
}
