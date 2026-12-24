# Plan

- R1–R2: el principal usa `secret-discovery` y `memoria`. Contrato cerrado de metadatos en `contracts/reference.schema.json`. Solo se admiten referencias no sensibles verificadas; el esquema limita la forma y el agente debe revisar el contenido.
- R3–R4: `proyectos-tareas-cun` define las operaciones y permisos. El perfil institucional coordina las skills; la plantilla portátil conserva el flujo mínimo. La ejecución depende de las herramientas del asistente.
- R5: pruebas de contrato con Node, evaluación de casos simulados, revisión y matriz de Windows y Ubuntu. La conexión real requiere credenciales suministradas fuera del catálogo.

## Escenarios de aceptación sin red

| Entrada simulada | Resultado comprobable |
|---|---|
| Repositorio con dos proyectos homónimos | Preguntar antes de vincular; cero escrituras remotas. |
| Proyecto existente sin tarea y permiso de lectura | Guardar solo la referencia de proyecto verificada. |
| Tarea existente en la segunda página | Vincular ambos IDs y omitir el alta. |
| Variable ausente y acceso a Infisical denegado | Detener la integración sin probar otras identidades ni pedir el valor. |
| Alta con respuesta perdida y tarea visible al reanudar | Comprobar identidad, registrar la tarea una vez y evitar repetir el POST. |
| PR pendiente y pruebas verdes con cierre condicionado a integración | Mantener la tarea en revisión. |
