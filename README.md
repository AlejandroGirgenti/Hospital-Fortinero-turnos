# Hospital Fortinero · Sistema de turnos

Sistema de turnos hospitalarios en React, pensado para ser completo, escalable y mantenible.
Es un proyecto de demostración: **usa solo datos ficticios**.

| Aplicación         | Qué es                                                   | Puerto |
| ------------------ | -------------------------------------------------------- | ------ |
| `apps/portal`      | Portal público del paciente (reservar y cancelar turnos) | 5173   |
| `apps/console`     | Consola de gestión (profesionales, recepción, admin)     | 5174   |
| `apps/api`         | API REST en NestJS (documentación en `/docs`)            | 3000   |
| `packages/ui`      | Sistema de diseño: tokens y componentes                  |        |
| `packages/schemas` | Roles, permisos, reglas de negocio y contratos (Zod)     |        |
| `packages/config`  | Configuración de TypeScript compartida                   |        |

## Reglas del hospital

- El paciente puede **cancelar hasta 24 h antes** del turno. **No puede reprogramar.**
- Solo **recepción** reprograma turnos.
- El profesional marca asistencia (presente, atendido, ausente); no reprograma ni anula.
- La consola exigirá 2FA (pendiente, Fase 3). El portal solo admite pacientes y la consola solo personal.

Están implementadas y probadas en `packages/schemas` y se aplican en las pantallas del portal y la consola.

## Requisitos

- Node.js 22 o superior (`.nvmrc`)
- pnpm 10 (`corepack enable` lo activa con la versión fijada en `package.json`)
- Docker, solo si querés PostgreSQL y Redis locales

## Primeros pasos

```bash
corepack enable
pnpm install
cp .env.example .env     # valores de desarrollo; nunca se versiona el .env
pnpm infra:up            # PostgreSQL y Redis
pnpm db:migrate          # crea las tablas
pnpm db:seed             # usuarios y agendas ficticios (solo desarrollo)
pnpm dev                 # portal, consola y API en paralelo
```

### Usuarios de ejemplo

`pnpm db:seed` crea cuentas ficticias, todas con la contraseña `Fortinero-dev-2026!`
(se cambia con `SEED_PASSWORD`). El seed se niega a correr con `NODE_ENV=production`.

| Correo                       | Rol           | Entra por |
| ---------------------------- | ------------- | --------- |
| `paciente@example.com`       | paciente      | portal    |
| `recepcion@example.com`      | recepción     | consola   |
| `lucia.ferreyra@example.com` | profesional   | consola   |
| `admin@example.com`          | administrador | consola   |

Probá la API (con `pnpm dev` corriendo) y revisá los endpoints en <http://localhost:3000/docs>:

```bash
curl -i -c cookies.txt -H "Content-Type: application/json" \
  -d '{"email":"paciente@example.com","password":"Fortinero-dev-2026!","app":"portal"}' \
  http://localhost:3000/api/v1/auth/login
curl -b cookies.txt http://localhost:3000/api/v1/auth/me
```

### Endpoints de turnos

Documentación completa y probable en <http://localhost:3000/docs>. Todo va bajo `/api/v1`.

| Método y ruta                            | Quién               | Qué hace                                    |
| ---------------------------------------- | ------------------- | ------------------------------------------- |
| `GET /specialties`, `GET /practitioners` | público             | Catálogo                                    |
| `GET /practitioners/:id/slots`           | paciente, recepción | Horarios libres (`?from=AAAA-MM-DD&to=...`) |
| `POST /appointments`                     | paciente, recepción | Reservar (`409` si el horario se ocupó)     |
| `GET /appointments/mine`                 | paciente            | Mis turnos                                  |
| `POST /appointments/:id/cancel`          | paciente, recepción | Cancelar (paciente: hasta 24 h antes)       |
| `POST /appointments/:id/reschedule`      | **solo recepción**  | Reprogramar, con control de versión         |

Los errores de reglas incluyen un `code` estable (`slot-taken`, `too-late`, `stale-version`...). Ver ADR 0007.

## Comandos

| Comando          | Qué hace                                                         |
| ---------------- | ---------------------------------------------------------------- |
| `pnpm dev`       | Levanta todo en modo desarrollo                                  |
| `pnpm build`     | Compila todos los paquetes y apps                                |
| `pnpm lint`      | ESLint (tipos estrictos, accesibilidad, límites de arquitectura) |
| `pnpm typecheck` | TypeScript estricto en todo el monorepo                          |
| `pnpm test`      | Pruebas unitarias y de componentes, más `css:check`              |
| `pnpm format`    | Formatea con Prettier                                            |
| `pnpm check`     | Todo lo anterior, igual que la CI                                |

## Estructura de cada app web

```
src/
  app/        rutas, proveedores y layout
  features/   una carpeta por funcionalidad; se importa solo por su index.ts
  shared/     utilidades y cliente HTTP sin lógica de negocio
```

Dependencias permitidas: `app` → `features` → `shared`. Una feature no importa de otra feature.
ESLint lo verifica (`eslint-plugin-boundaries`).

## Pruebas con base de datos

Las pruebas de la API corren contra un PostgreSQL real: crean una base temporal, aplican las migraciones
y la eliminan al terminar. Para activarlas definí `TEST_DATABASE_URL` (ver `.env.example`, con
`pnpm infra:up` ya hay un servidor). Sin esa variable se omiten con un aviso; en la CI son obligatorias.

## Calidad automática

- **Pre-commit** (Husky + lint-staged): ESLint y Prettier sobre lo que cambia.
- **Commit-msg** (commitlint): [Conventional Commits](https://www.conventionalcommits.org/) con alcance
  `portal`, `console`, `api`, `ui`, `schemas`, `config`, `infra`, `ci`, `docs` o `deps`.
- **CI** (`.github/workflows/ci.yml`): formato, compilación, lint, tipos, pruebas y auditoría de dependencias.

## Estado y hoja de ruta

| Fase | Contenido                                             | Estado                                                                                                                      |
| ---- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| 0    | Fundaciones: monorepo, calidad, CI, sistema de diseño | **Hecha**                                                                                                                   |
| 1    | Núcleo de turnos y portal                             | **En curso**: modelo de datos y autenticación hechos; faltan horarios, reserva y cancelación en la API y conectar el portal |
| 2    | Consola: agendas, recepción, reprogramación           | Pendiente                                                                                                                   |
| 3    | Administración y endurecimiento (2FA, auditoría)      | Pendiente                                                                                                                   |
| 4    | Tiempo real y notificaciones                          | Pendiente                                                                                                                   |
| 5    | Pulido y demo pública                                 | Pendiente                                                                                                                   |

### Lo que todavía no existe (a propósito)

- Pantallas de inicio de sesión en el portal y la consola (la API ya tiene login, renovación y roles).
- `Idempotency-Key` en la reserva y excepciones de agenda (feriados, licencias).
- 2FA en la consola.
- Cliente de la API generado desde OpenAPI.
- Dockerfiles de las apps web (la API sí tiene el suyo).
- Las pantallas siguen usando datos ficticios en memoria hasta conectar la API de turnos.

Las decisiones de arquitectura están en [`docs/adr`](docs/adr/README.md).
