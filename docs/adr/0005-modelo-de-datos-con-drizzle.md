# 0005. Modelo de datos con Drizzle y restricciones en PostgreSQL

## Contexto

El plan original proponía Prisma. Al implementarlo, el entorno de desarrollo asistido no podía
descargar los motores binarios de Prisma, y eso impedía generar el cliente y ejecutar las
migraciones para verificarlas. Además, el sistema necesita restricciones que ningún ORM expresa por
completo (exclusión de rangos con `gist`).

## Decisión

- **Drizzle ORM** con el driver `pg`. El esquema se escribe en TypeScript (`apps/api/src/database/schema`)
  y los tipos se infieren de él. Todo se instala desde npm, sin binarios.
- Las **migraciones son archivos SQL versionados** (`apps/api/drizzle`). Se generan con
  `pnpm db:generate` y se aplican con `pnpm db:migrate`. Las que Drizzle no puede generar se escriben a mano
  (`0001_appointment_constraints.sql`).
- Los **valores de los enums** (roles y estados) se importan de `@fortinero/schemas`: una sola fuente.
- **Los horarios libres no se guardan**: se calculan a partir de la agenda semanal
  (`practitioner_schedules`) menos los turnos existentes. Así no hay miles de filas que mantener ni
  desincronizar. Las horas de la agenda son locales del hospital; los turnos se guardan en UTC.

### Anti-solapamiento

Dos restricciones `EXCLUDE USING gist` sobre `appointments` (extensión `btree_gist`):

- un profesional no puede tener dos turnos activos que se solapen;
- un paciente no puede tener dos turnos activos que se solapen.

Usan el rango semiabierto `[inicio, fin)`, de modo que un turno puede empezar justo cuando termina otro,
y se ignoran los turnos cancelados (cancelar libera el horario). Validar en el código de la API no
alcanza: dos solicitudes simultáneas podrían pasar la validación a la vez. La base de datos es la
última defensa, y la prueba `constraints.test.ts` lo verifica lanzando dos reservas concurrentes.

## Consecuencias

- Las pruebas de la API corren contra un PostgreSQL real (una base temporal por ejecución), no contra
  una simulación. La CI levanta PostgreSQL como servicio.
- Cuando el código de reserva exista, debe traducir el error `23P01` (exclusion_violation) a una
  respuesta `409 Conflict`.
- Si en el futuro se prefiere Prisma, el modelo y las migraciones SQL se conservan; cambia la capa de acceso.
