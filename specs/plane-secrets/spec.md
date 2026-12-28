# Gestión de tareas y referencias de acceso

Como responsable de un repositorio quiero que el agente principal retome la tarea correcta, encuentre los accesos autorizados y registre el avance sin divulgar credenciales ni duplicar trabajo.

- R1. Antes de pedir una variable, resolver su nombre y ámbito, validar la referencia recordada y buscar de forma acotada primero en el almacén de secretos (Infisical) y, solo si el proyecto no tiene almacén o el nombre no existe en él, en el entorno del proceso (orden fijado el 2026-12-27; antes dependía de la política local). Ante denegación detenerse, sin cambiar de origen. Nunca solicitar valores en el chat, volcar secretos ni compartirlos con subagentes.
- R2. Guardar y releer por repositorio referencias verificadas y los IDs reales del proyecto y de cada tarea de Plane vinculada, incluso si ya existían. No inventar IDs, mezclar ámbitos ni usar la memoria como autorización.
- R3. El principal descubre gestor, proyecto y tarea, valida la identidad, evita duplicados, pregunta por ambigüedad o datos faltantes y gestiona hitos autorizados. Solo cierra con evidencia y política de entrega cumplida.
- R4. Ante desconexión, conservar la continuidad local permitida y reconciliar antes de escribir. El Markdown portátil funciona sin servicios, instalador ni subagentes.
- R5. Verificar contratos y escenarios ficticios de éxito, ausencia, acceso denegado, duplicación y recuperación. Sin cuentas reales en pruebas ni cambios globales.
