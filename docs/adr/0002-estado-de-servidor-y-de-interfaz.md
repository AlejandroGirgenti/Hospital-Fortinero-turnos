# 0002. Estado de servidor con TanStack Query, de interfaz con Zustand

## Contexto

Mezclar en un mismo almacén los datos que vienen de la API (turnos, políticas) con el estado
efímero de la pantalla (qué día está elegido) es una fuente habitual de errores: datos viejos,
duplicados y lógica de sincronización escrita a mano.

## Decisión

- Todo lo que viene del servidor se pide y se cachea con **TanStack Query**.
- El estado puramente de interfaz vive en **Zustand**, dentro de la feature que lo usa
  (por ejemplo `features/booking/booking-store.ts`).
- Las respuestas de la API se validan con los esquemas de `@fortinero/schemas` antes de usarse.

## Consecuencias

- La caché, los reintentos y la invalidación los resuelve una sola herramienta.
- Los stores son pequeños y fáciles de probar.
- Si la API no responde, la interfaz usa valores por defecto compartidos en lugar de quedar en blanco
  (ver `usePolicies`).
