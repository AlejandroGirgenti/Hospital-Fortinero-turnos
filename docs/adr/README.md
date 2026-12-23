# Registro de decisiones de arquitectura (ADR)

Cada decisión importante se documenta en un archivo numerado: contexto, decisión y consecuencias.
Si una decisión cambia, no se edita: se agrega un ADR nuevo que la reemplaza.

| N.º                                              | Decisión                                                       | Estado   |
| ------------------------------------------------ | -------------------------------------------------------------- | -------- |
| [0001](0001-monorepo-y-dos-aplicaciones.md)      | Monorepo con dos aplicaciones web y una API                    | Aceptada |
| [0002](0002-estado-de-servidor-y-de-interfaz.md) | Estado de servidor con TanStack Query, de interfaz con Zustand | Aceptada |
| [0003](0003-reglas-de-negocio-compartidas.md)    | Reglas de negocio compartidas en `packages/schemas`            | Aceptada |
| [0004](0004-tokens-de-diseno-en-tailwind.md)     | Tokens de diseño como única fuente, en Tailwind v4             | Aceptada |
| [0005](0005-modelo-de-datos-con-drizzle.md)      | Modelo de datos con Drizzle y restricciones en PostgreSQL      | Aceptada |
| [0006](0006-autenticacion-y-sesiones.md)         | Autenticación y sesiones                                       | Aceptada |
| [0007](0007-reglas-de-reserva-de-turnos.md)      | Reglas de reserva, cancelación y reprogramación                | Aceptada |
| [0008](0008-portal-conectado-a-la-api.md)        | Portal: sesión por cookies, renovación y datos de servidor     | Aceptada |
