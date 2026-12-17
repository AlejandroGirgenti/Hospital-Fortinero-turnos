# 0006. Autenticación y sesiones

## Contexto

Los pacientes y el personal usan aplicaciones distintas, con riesgos distintos. Los datos del hospital
son sensibles: la sesión no debe poder robarse con un script inyectado en la página, y una cuenta
no debe poder adivinarse a fuerza bruta.

## Decisión

**Sesión con dos cookies `HttpOnly`** (el JavaScript de la página nunca ve los tokens):

| Cookie         | Contenido                                | Vida                           | Alcance                                |
| -------------- | ---------------------------------------- | ------------------------------ | -------------------------------------- |
| `fortinero_at` | JWT de acceso (HS256, con `iss` y `aud`) | 15 minutos                     | toda la API, `SameSite=Lax`            |
| `fortinero_rt` | Token opaco aleatorio de renovación      | 7 días paciente, 12 h personal | solo `/api/v1/auth`, `SameSite=Strict` |

- **Renovación rotativa**: cada token de renovación sirve una sola vez. Si se presenta uno ya usado, se
  asume robo y se revoca toda la familia de tokens de esa sesión. En la base solo se guarda el hash SHA-256.
- **La renovación no extiende la sesión**: vence en la fecha original (el personal debe volver a
  iniciar sesión cada turno de trabajo).
- **Contraseñas con scrypt** (parámetros OWASP) del módulo `crypto` de Node: sin dependencias nativas.
  Al ingresar con un hash viejo, se actualiza al formato actual.
- **Una aplicación, un tipo de rol**: el portal solo admite pacientes y la consola solo personal
  (`canUseApp` en `@fortinero/schemas`). Con la app equivocada se responde igual que con una clave mala.
- **Respuesta única ante fallos** ("Credenciales inválidas.") y se hace el mismo trabajo criptográfico
  aunque el correo no exista, para no revelar qué cuentas existen.
- **Bloqueo por cuenta**: 5 fallos seguidos bloquean 15 minutos. **Límite por IP**: 10 intentos por minuto
  en el login y 100 por minuto en general.
- **Guards globales, privado por defecto**: toda ruta exige sesión salvo las marcadas `@Public()`.
  Los permisos se declaran con `@RequirePermission(...)` y se resuelven con la matriz de `@fortinero/schemas`.
- **Defensa CSRF**: cookies `SameSite` y, en peticiones que cambian datos, rechazo de cualquier
  cabecera `Origin` fuera de la lista permitida.
- **Auditoría**: inicios de sesión (con éxito o fallidos), cierres y reutilización de tokens, sin datos sensibles.

## Consecuencias

- El bloqueo por cuenta permite que alguien bloquee a propósito la cuenta de otra persona durante 15 minutos.
  Se acepta a cambio de frenar la fuerza bruta; la auditoría deja rastro.
- Pendiente (Fase 3): 2FA obligatorio en la consola, limpieza periódica de tokens vencidos y almacenamiento
  compartido (Redis) del límite de peticiones cuando haya más de una instancia de la API.
- Si la API y las apps web quedan en sitios distintos (no solo subdominios), habrá que revisar `SameSite`.
