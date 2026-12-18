import type { Role } from "./roles";

/**
 * Matriz de permisos (RBAC). Es la única fuente: la API la aplica en sus guards
 * y las aplicaciones web la usan solo para mostrar u ocultar acciones.
 *
 * Reglas del hospital:
 * - El paciente puede reservar y cancelar (con ventana de 24 h), pero NO reprogramar.
 * - Solo recepción reprograma turnos.
 */
export const PERMISSIONS = {
  "appointment:book": ["patient", "receptionist"],
  "appointment:view-own": ["patient"],
  "appointment:cancel": ["patient", "receptionist"],
  "appointment:reschedule": ["receptionist"],
  "appointment:mark-status": ["practitioner", "receptionist"],
  "schedule:edit-own": ["practitioner"],
  "patient:register": ["receptionist"],
  "patient:search": ["receptionist"],
  "catalog:manage": ["admin"],
  "user:manage-roles": ["admin"],
  "audit:view": ["admin"],
  "report:view": ["admin"],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: Role, permission: Permission): boolean {
  return (PERMISSIONS[permission] as readonly Role[]).includes(role);
}
