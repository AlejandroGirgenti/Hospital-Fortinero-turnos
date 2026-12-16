# 0001. Monorepo con dos aplicaciones web y una API

## Contexto

Los pacientes y el personal del hospital usan el sistema de formas muy distintas. Los pacientes
entran desde el celular, ocasionalmente, y necesitan pocas pantallas muy claras. El personal trabaja
todo el día en una computadora, con tablas densas y atajos. Tienen roles, seguridad (2FA obligatorio
en la consola) y ritmos de cambio diferentes.

## Decisión

- `apps/portal`: portal público del paciente.
- `apps/console`: consola de gestión (profesionales, recepción y administración).
- `apps/api`: API REST única (NestJS) para ambas.
- `packages/ui`, `packages/schemas`, `packages/config`: código compartido.

Todo vive en un solo repositorio gestionado con pnpm workspaces y Turborepo.

## Consecuencias

- Cada app se compila, se prueba y se despliega por separado; un error en la consola no tumba el portal.
- La consola puede exigir 2FA y una superficie de ataque distinta sin afectar al portal.
- Los contratos y las reglas se comparten sin copiar código, y un cambio en ellos rompe la
  compilación de quien los use mal.
- Costo: más configuración inicial que una sola app. Se compensa con Turborepo (caché y orden de tareas).
