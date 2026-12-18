# 0007. Reglas de reserva, cancelación y reprogramación

## Contexto

Reservar, cancelar y reprogramar turnos es el corazón del sistema y donde más fácil es cometer errores
silenciosos: dos personas que reservan el mismo horario a la vez, una regla que la pantalla muestra pero
el servidor no aplica, o un horario que se corre una hora por una mala conversión de zona horaria.

## Decisión

**Quién puede hacer qué** (la fuente es `PERMISSIONS` en `@fortinero/schemas`; la API lo aplica con guards):

| Acción           | Paciente                     | Recepción                       | Profesional |
| ---------------- | ---------------------------- | ------------------------------- | ----------- |
| Reservar         | Sí, solo para sí mismo       | Sí, para un paciente            | No          |
| Ver "mis turnos" | Sí                           | No                              | No          |
| Cancelar         | Sus turnos, hasta 24 h antes | Cualquiera que no haya empezado | No          |
| **Reprogramar**  | **No**                       | **Sí**                          | **No**      |

**El servidor es la autoridad.** La regla de las 24 h (`canPatientCancel`) y la ventana de reserva
(`isWithinBookingWindow`) viven en `@fortinero/schemas`: las pantallas las usan para explicar y la API para
decidir. Un paciente que intenta cancelar con menos de 24 h recibe `409` con el código `too-late`, aunque
llame a la API directamente.

**Horarios libres calculados, no guardados** (ver ADR 0005): `generateSlots` expande la agenda semanal en
turnos. Las horas de la agenda son las locales del hospital (`America/Argentina/Buenos_Aires`) y se
convierten a UTC turno por turno, de modo que un cambio de horario de verano no los desfase. Se reserva
solo a futuro y hasta 60 días adelante. Un pedido de reserva debe coincidir _exactamente_ con un turno de
la agenda: no se aceptan horarios intermedios ni fuera de horario.

**Concurrencia.** La verificación "¿está libre?" no se hace en el código sino en la base de datos: se
intenta insertar y la restricción `EXCLUDE` rechaza el solapamiento. La API traduce ese error a
`409 Conflict` con un código estable: `slot-taken` (el profesional ya tiene turno) o `patient-busy` (el
paciente ya tiene otro turno a esa hora).

**Reprogramación con control de versión.** Cada turno tiene un número de `version`. Reprogramar exige
`expectedVersion` (la versión que la persona vio). El `UPDATE` solo se aplica si la versión sigue siendo
esa; si otra persona lo cambió mientras tanto, responde `409 stale-version`. Así dos recepcionistas no se
pisan sin enterarse.

**Códigos de error estables** (`APPOINTMENT_ERROR_CODES`): las aplicaciones web deciden qué mostrar por el
`code`, no por el texto del mensaje.

**Un paciente no se entera de turnos ajenos**: pedir cancelar el turno de otra persona devuelve `404`, igual
que si no existiera.

## Consecuencias

- Pendiente: cabecera `Idempotency-Key` para que un reintento por mala conexión no genere un segundo turno
  (hoy el segundo intento devolvería `409`, que es seguro pero poco amable).
- Pendiente: que recepción cambie también de profesional al reprogramar, y la agenda y marcado de asistencia
  del profesional (Fase 2).
- Las excepciones de agenda (feriados, licencias, bloqueos puntuales) no existen todavía: hoy la agenda es
  solo semanal.
