import type { Role } from "./roles";

/** Las dos aplicaciones web desde las que se puede iniciar sesión. */
export const APPS = ["portal", "console"] as const;

export type App = (typeof APPS)[number];

/**
 * Qué roles pueden ingresar a cada aplicación: el portal es solo para pacientes
 * y la consola solo para el personal del hospital.
 */
export const APP_ROLES = {
  portal: ["patient"],
  console: ["practitioner", "receptionist", "admin"],
} as const satisfies Record<App, readonly Role[]>;

export function canUseApp(role: Role, app: App): boolean {
  return (APP_ROLES[app] as readonly Role[]).includes(role);
}
