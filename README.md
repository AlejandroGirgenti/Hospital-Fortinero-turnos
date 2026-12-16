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
- La consola exigirá 2FA (pendiente, Fase 3).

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
pnpm infra:up            # PostgreSQL y Redis (todavía no los usa la API)
pnpm dev                 # portal, consola y API en paralelo
```

## Comandos

| Comando          | Qué hace                                            |
| ---------------- | --------------------------------------------------- |
| `pnpm dev`       | Levanta todo en modo desarrollo                     |
| `pnpm build`     | Compila todos los paquetes y apps                   |
| `pnpm lint`      | Compila schemas y corre ESLint                      |
| `pnpm typecheck` | TypeScript estricto en todo el monorepo             |
| `pnpm test`      | Pruebas unitarias y de componentes, más `css:check` |
| `pnpm format`    | Formatea con Prettier                               |
| `pnpm check`     | Todo lo anterior, igual que la CI                   |

## Estructura de cada app web

```
src/
  app/        rutas, proveedores y layout
  features/   una carpeta por funcionalidad; se importa solo por su index.ts
  shared/     utilidades y cliente HTTP sin lógica de negocio
```

Dependencias permitidas: `app` → `features` → `shared`. Una feature no importa de otra feature.
ESLint lo verifica (`eslint-plugin-boundaries`).

## Calidad automática

- **Pre-commit** (Husky + lint-staged): ESLint y Prettier sobre lo que cambia.
- **Commit-msg** (commitlint): [Conventional Commits](https://www.conventionalcommits.org/) con alcance
  `portal`, `console`, `api`, `ui`, `schemas`, `config`, `infra`, `ci`, `docs` o `deps`.
- **CI** (`.github/workflows/ci.yml`): formato, compilación, lint, tipos, pruebas y auditoría de dependencias.

## Estado y hoja de ruta

| Fase | Contenido                                                                       | Estado    |
| ---- | ------------------------------------------------------------------------------- | --------- |
| 0    | Fundaciones: monorepo, calidad, CI, sistema de diseño                           | **Hecha** |
| 1    | Núcleo de turnos y portal: modelo de datos, autenticación y roles, reserva real | Pendiente |
| 2    | Consola: agendas, recepción, reprogramación                                     | Pendiente |
| 3    | Administración y endurecimiento (2FA, auditoría)                                | Pendiente |
| 4    | Tiempo real y notificaciones                                                    | Pendiente |
| 5    | Pulido y demo pública                                                           | Pendiente |

### Lo que todavía no existe (a propósito)

- Inicio de sesión, JWT y guards de roles en la API.
- Base de datos: Prisma y las migraciones (el `docker-compose.yml` ya levanta PostgreSQL).
- Cliente de la API generado desde OpenAPI.
- Dockerfiles de las apps web (la API sí tiene el suyo).
- Las pantallas usan datos ficticios en memoria hasta la Fase 1.

Las decisiones de arquitectura están en [`docs/adr`](docs/adr/README.md).
