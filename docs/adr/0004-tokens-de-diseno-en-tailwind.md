# 0004. Tokens de diseño como única fuente, en Tailwind v4

## Contexto

El diseño (colores, tipografías, espaciado, densidad) debe ser idéntico en el portal y la consola, y
cumplir contraste WCAG AA.

## Decisión

Los tokens se definen una sola vez en `packages/ui/src/theme.css` con `@theme` de Tailwind v4 y se
importan desde ambas apps. Los componentes (`@fortinero/ui`) usan solo esas utilidades.

- Texto sobre el color de acento: siempre `on-accent`, nunca blanco.
- La densidad se cambia con `data-density="compact"` en `<html>` (la consola); el portal usa la cómoda.
- `pnpm test` incluye `css:check`, que falla si un componente usa una utilidad que ya no existe
  en el tema.

## Consecuencias

- Cambiar un color es un cambio en un solo archivo.
- Cada app debe declarar `@source` hacia `packages/ui/src` para que Tailwind genere esas clases.
