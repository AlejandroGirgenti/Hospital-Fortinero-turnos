-- Restricciones que Drizzle no puede expresar. Es la última defensa contra turnos
-- superpuestos: aunque dos solicitudes lleguen a la vez, la base rechaza la segunda.

CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint

-- Un profesional no puede tener dos turnos activos que se solapen.
-- El rango es semiabierto [inicio, fin): un turno puede empezar justo cuando termina otro.
ALTER TABLE "appointments"
  ADD CONSTRAINT "appointments_no_practitioner_overlap"
  EXCLUDE USING gist (
    "practitioner_id" WITH =,
    tstzrange("starts_at", "ends_at", '[)') WITH &&
  ) WHERE ("status" <> 'cancelled');
--> statement-breakpoint

-- Un paciente tampoco puede estar en dos turnos activos a la vez.
ALTER TABLE "appointments"
  ADD CONSTRAINT "appointments_no_patient_overlap"
  EXCLUDE USING gist (
    "patient_id" WITH =,
    tstzrange("starts_at", "ends_at", '[)') WITH &&
  ) WHERE ("status" <> 'cancelled');
