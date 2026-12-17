import { APPOINTMENT_STATUSES, ROLES } from "@fortinero/schemas";
import { pgEnum } from "drizzle-orm/pg-core";

// Los valores salen de `@fortinero/schemas`: una sola fuente para la base y para la interfaz.
export const roleEnum = pgEnum("role", ROLES);
export const appointmentStatusEnum = pgEnum("appointment_status", APPOINTMENT_STATUSES);
