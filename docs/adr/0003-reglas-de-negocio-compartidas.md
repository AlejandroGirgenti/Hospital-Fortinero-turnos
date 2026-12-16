# 0003. Reglas de negocio compartidas en `packages/schemas`

## Contexto

Reglas como "el paciente cancela hasta 24 h antes" o "solo recepción reprograma" deben cumplirse
siempre, pero también deben explicarse bien en pantalla. Si la interfaz y la API las implementan por
separado, tarde o temprano se contradicen.

## Decisión

Las reglas viven como funciones puras en `@fortinero/schemas` (`canPatientCancel`, `can`,
`PERMISSIONS`), con pruebas de sus casos límite (por ejemplo, exactamente 24 h sí se puede cancelar;
24 h menos 1 ms no).

- **La API es la autoridad**: vuelve a evaluar cada regla en el servidor.
- **La interfaz solo explica**: usa las mismas funciones para deshabilitar un botón y decir por qué.
  Ocultar un botón nunca reemplaza la validación del servidor.

El paquete se compila (ESM + CJS + tipos) porque la API de Nest compila a CommonJS y no puede importar
código `.ts` desde `node_modules`.

## Consecuencias

- Una sola fuente de verdad, probada una sola vez.
- Se agrega un paso de compilación al paquete; Turborepo lo ejecuta antes que sus dependientes.
