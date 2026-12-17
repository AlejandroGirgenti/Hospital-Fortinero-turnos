import { z } from "zod";

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    CORS_ORIGINS: z
      .string()
      .default("http://localhost:5173,http://localhost:5174")
      .transform((value) =>
        value
          .split(",")
          .map((origin) => origin.trim())
          .filter(Boolean),
      ),
    DATABASE_URL: z.url(),
    REDIS_URL: z.url(),
    /** Firma de los tokens de acceso. */
    JWT_SECRET: z.string().min(32, "Debe tener al menos 32 caracteres."),
    /** Cantidad de proxies de confianza delante de la API (para ver la IP real del cliente). */
    TRUST_PROXY: z.coerce.number().int().min(0).max(10).default(0),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === "production" && env.JWT_SECRET.startsWith("dev-")) {
      ctx.addIssue({
        code: "custom",
        path: ["JWT_SECRET"],
        message: "No uses el secreto de desarrollo en producción.",
      });
    }
  });

export type Env = z.infer<typeof envSchema>;

/**
 * Valida las variables de entorno al arrancar. Si falta alguna o es inválida,
 * el proceso falla de inmediato y dice cuáles, en lugar de romper más tarde.
 */
export function loadEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (result.success) return result.data;

  const details = result.error.issues
    .map((issue) => `  - ${issue.path.join(".") || "(raíz)"}: ${issue.message}`)
    .join("\n");
  throw new Error(`Configuración inválida:\n${details}`);
}
