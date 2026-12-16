import type { ZodType } from "zod";

/** Error de red o de la API, con el estado HTTP cuando lo hay. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** GET que valida la respuesta con un esquema compartido: lo que no cumple el contrato no entra. */
export async function getJson<T>(path: string, schema: ZodType<T>): Promise<T> {
  const response = await fetch(path, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new ApiError(`La API respondió ${response.status}.`, response.status);
  return schema.parse(await response.json());
}
