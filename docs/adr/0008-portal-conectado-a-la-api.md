# 0008. Portal conectado a la API

## Contexto

El portal funcionaba con datos ficticios en memoria. Para conectarlo a la API hacía falta decidir
cómo guarda la sesión el navegador, qué pasa cuando vence el token de acceso (15 minutos) y cómo
se organiza el código para que las pantallas privadas no filtren datos entre personas.

## Decisión

- **Sin tokens en JavaScript.** El navegador usa solo las cookies `HttpOnly` de la API (ADR 0006).
  El portal nunca lee ni guarda un token: no hay nada en `localStorage` que robar. En desarrollo,
  Vite reenvía `/api` a la API, así que todo es del mismo origen y no se necesita CORS con credenciales.
- **Renovación transparente.** El cliente HTTP (`shared/api/http.ts`) ante un `401` renueva la sesión
  y repite la llamada una vez. Si varias llamadas fallan a la vez comparten **una sola** renovación:
  el token de renovación rota y usarlo dos veces se interpreta como robo (revoca la sesión).
  No se intenta renovar en `login`, `refresh` ni `logout`, donde un 401 es una respuesta normal.
- **La sesión es un dato de servidor.** `GET /auth/me` con TanStack Query (clave `["session"]`);
  un 401 significa "visitante", no error. Si una consulta privada recibe 401 incluso tras renovar,
  la sesión pasa a "visitante" y las rutas privadas redirigen a `/ingresar`.
- **Datos privados bajo una raíz común** (`["me", ...]`). Al salir se descartan de una vez, para que
  la siguiente persona que use el navegador no vea turnos ajenos desde la caché.
- **La interfaz decide por `code`, no por texto.** Los errores de reglas (`slot-taken`, `patient-busy`,
  `too-late`…) traen un código estable; los mensajes al paciente se escriben en el portal.
  Si el horario se ocupó, se quita de la selección y se vuelven a pedir los horarios libres.
- **Días del hospital.** La API entrega instantes UTC; el portal agrupa por día calendario de
  Buenos Aires (`hospitalDateKey`), nunca por `toISOString().slice(0, 10)`.
- **Las rutas privadas del portal son una comodidad, no la seguridad.** La API exige sesión y permisos
  en cada llamada; `RequireAuth` solo evita mostrar pantallas que no van a funcionar.
- **Pruebas sin servidor de mocks externo.** `src/test/mock-api.ts` reemplaza `fetch` y falla ante
  cualquier llamada sin manejador. Los ayudantes de `src/test` solo pueden importarse desde archivos
  `*.test.*` (regla de `eslint-plugin-boundaries`).

## Consecuencias

- Una pestaña con la sesión vencida se recupera sola mientras el token de renovación siga vigente.
- Si dos pestañas renuevan a la vez, una puede reusar un token rotado y cerrar la sesión: es el
  costo de la detección de robo; se acepta y el usuario solo vuelve a ingresar.
- El cliente se escribe a mano con esquemas compartidos; generarlo desde OpenAPI queda pendiente.
