import { z } from "zod";

export const loginSchema = z.object({
  email: z.email("Ingresá un correo válido."),
  password: z.string().min(1, "Ingresá tu contraseña."),
});

export type LoginRequest = z.infer<typeof loginSchema>;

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
