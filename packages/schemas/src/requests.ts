import { z } from "zod";
import { APPS } from "./apps";
import { roleSchema } from "./roles";

export const loginSchema = z.object({
  email: z.email("Ingresá un correo válido."),
  password: z
    .string()
    .min(1, "Ingresá tu contraseña.")
    .max(256, "La contraseña es demasiado larga."),
  /** Aplicación desde la que se inicia sesión: decide qué roles pueden entrar. */
  app: z.enum(APPS),
});

export type LoginRequest = z.infer<typeof loginSchema>;

/** Datos de la persona autenticada que la API entrega a las aplicaciones web. */
export const sessionUserSchema = z.object({
  id: z.uuid(),
  email: z.email(),
  fullName: z.string(),
  role: roleSchema,
});

export type SessionUser = z.infer<typeof sessionUserSchema>;

export const authResponseSchema = z.object({ user: sessionUserSchema });

export type AuthResponse = z.infer<typeof authResponseSchema>;

export const bookAppointmentSchema = z.object({
  slotId: z.uuid(),
  reason: z.string().trim().max(500).optional(),
});

export type BookAppointmentRequest = z.infer<typeof bookAppointmentSchema>;

/** Políticas que la API expone para que la interfaz no duplique constantes. */
export const policiesSchema = z.object({
  patientCancellationWindowHours: z.number().int().positive(),
});

export type PoliciesResponse = z.infer<typeof policiesSchema>;
