# @fortinero/ui

Sistema de diseño de **Hospital Fortinero**. Lo comparten el portal del paciente (`apps/portal`) y la consola de gestión (`apps/console`). Los valores salen del lienzo de diseño (páginas «Color y contraste», «Tipografía y medidas» y «Componentes»).

## Instalación en una app del monorepo

1. Agregá la dependencia en `package.json` de la app: `"@fortinero/ui": "workspace:*"`.
2. En el CSS de entrada, en este orden:

```css
@import "tailwindcss";
@import "@fortinero/ui/theme.css";
@source "../../../packages/ui/src";
```

3. Cargá las tipografías (no vienen en el paquete):

```ts
import "@fontsource-variable/inter";
import "@fontsource-variable/plus-jakarta-sans";
```

4. La consola declara la densidad compacta; el portal usa la cómoda por defecto:

```html
<html lang="es" data-density="compact"></html>
```

## Qué incluye

| Pieza         | Para qué                                                                |
| ------------- | ----------------------------------------------------------------------- |
| `theme.css`   | Tokens de color, tipografía, radios y densidad como tema de Tailwind v4 |
| `Button`      | `variant`: `primary`, `secondary`, `quiet`. `size`: `sm`, `md`, `lg`    |
| `StatusBadge` | Estado del turno con su etiqueta de texto                               |
| `SlotButton`  | Horario libre, elegido u ocupado                                        |
| `DayButton`   | Día libre, elegido o sin turnos                                         |
| `TextField`   | Campo con etiqueta, ayuda y error accesibles                            |
| `Callout`     | Aviso `info`, `warning` o `danger`                                      |
| `Card`        | Tarjeta base con relleno según densidad                                 |

```tsx
import { Button, Callout, SlotButton, StatusBadge } from "@fortinero/ui";

<StatusBadge status="confirmed" />
<SlotButton time="10:30" selected />
<Button disabled>Cancelar turno</Button>
<Callout tone="warning">Faltan menos de 24 h. Comunicate con recepción.</Callout>
```

## Reglas de diseño que el código respeta

- **El estado nunca va solo en color.** `StatusBadge` siempre muestra texto; un horario ocupado se tacha además de atenuarse.
- **Texto sobre el acento:** siempre `text-on-accent`. No usar texto blanco sobre `accent` ni sobre `accent-strong`: no alcanza el contraste AA.
- **Una acción deshabilitada lleva un aviso** que explica el motivo (`Callout`), por ejemplo la cancelación a menos de 24 h.
- **Foco visible** en todo control interactivo (anillo de 2 px separado 2 px).
- **Área táctil mínima de 44 px.** El tamaño `sm` (36 px) es solo para filas de tabla con separación.
- **Reprogramar no es una acción del paciente:** el portal no debe exponer ese botón; solo la consola de recepción.

## Verificación

```bash
npm run verify   # tipos, pruebas de componentes y compilación de las utilidades CSS
```

`css:check` compila Tailwind con los tokens y comprueba que cada utilidad usada por los componentes exista. Si renombrás un token y un componente sigue usando el nombre viejo, falla.

## Agregar un componente

1. Diseñalo primero en el lienzo, en la página «Componentes», con el mismo nombre que tendrá en código.
2. Usá solo tokens de `theme.css`; si falta uno, agregalo allí y en la página de color.
3. Escribí la prueba junto al componente: rol accesible, estados y teclado.
4. Exportalo desde `src/index.ts`.
