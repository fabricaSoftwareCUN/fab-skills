# Extensión opcional de OpenCode V2

Para usar solo instrucciones, sigue [el modo portátil](../README.md). Esta extensión opcional añade avisos de ejecución y un subagente `coder` para OpenCode V2 (referencia: 2.7.0). En Windows y Linux el agente copia directamente tres archivos. No necesita ejecutar un instalador ni instalar dependencias del catálogo.

Para reconstruir el resto del entorno (agentes `qa`, `reviewer` y `devops`, servidores MCP, Plane con Infisical y comunicación por Google Workspace) sigue [el entorno de referencia](ENTORNO.md).

## Aplicación por un agente de IA

1. Confirma el proyecto y el alcance. Usa como destino **`<proyecto>/.opencode/`** por defecto. Para alcance global autorizado usa la ruta que devuelve `opencode debug paths config`. Comprueba `opencode --version` y revisa que el código de origen sea de confianza: el plugin se ejecuta en el servidor.
2. Compara los archivos de origen y destino antes de escribir. Revisa si `agents.coder` o `agent-lessons` ya están definidos en `opencode.json` o `opencode.jsonc` del proyecto o globalmente. No imprimas sus contenidos. Evita rutas enlazadas que apunten fuera del alcance, configuraciones duplicadas y sobrescrituras. Si existe un `coder` personalizado, conserva el modelo, permisos y reglas más restrictivas; explica conflictos con `steps` y `system` antes de fusionar. Si no hay autorización para resolverlos, conserva el modo portátil.
3. Crea solo los directorios faltantes. Copia desde este catálogo o crea los archivos con el mismo contenido UTF-8 y saltos LF. Si son idénticos, omite la escritura.

| Origen en `fab-skills` | Ruta relativa al destino |
|---|---|
| [factory/opencode/agents/coder.md](agents/coder.md) | `agents/coder.md` |
| [factory/opencode/plugins/agent-lessons/core.ts](plugins/agent-lessons/core.ts) | `plugins/agent-lessons/core.ts` |
| [factory/opencode/plugins/agent-lessons/index.ts](plugins/agent-lessons/index.ts) | `plugins/agent-lessons/index.ts` |

4. Copia `core.ts` antes de `index.ts`. OpenCode descubre el directorio `plugins/agent-lessons` automáticamente. No añadas otra entrada en JSONC ni copies las pruebas o el catálogo entero. Fusiona las reglas de memoria del perfil seleccionado en el archivo de instrucciones del proyecto si aún faltan.
5. Desde el proyecto destino, comprueba los archivos y la configuración efectiva. Filtra la salida para informar solo del agente y del plugin correspondientes.

```sh
opencode debug agents
opencode plugin list
```

Confirma `coder` en modo `subagent` con `steps: 75` o el límite aprobado por el equipo. El listado de paquetes puede omitir plugins locales. Si ocurre, comprueba en un proceso aislado `opencode --standalone --print-logs --log-level debug api get /api/plugin` si aparece la carga de `plugins/agent-lessons/index.ts` y si hay errores. No compartas los logs completos. La detección del archivo no prueba el comportamiento del modelo. Consulta [carga de plugins locales](https://opencode.ai/docs/plugins/). No reinicies servicios compartidos sin autorización.

> **Migración desde `plugins/hooks`:** si la instalación ya tiene el directorio `plugins/hooks`, retíralo al adoptar `plugins/agent-lessons`. Con ambos cargados, cada aviso se emite dos veces.

## Alcance y mantenimiento

Entrega un inventario: revisión de origen, destino, archivos creados, fusionados u omitidos, verificaciones y pendientes. Para actualizar, compara la revisión aplicada con el nuevo origen y preserva las personalizaciones. Para retirar, solicita autorización, identifica los archivos creados y revierte únicamente esos cambios. Si hay diferencias locales, detente antes de eliminar o reemplazar nada. Conserva el protocolo portátil salvo indicación expresa.

## Transferencia de conocimiento

Aplica el [protocolo](../AGENTS.md) o la plantilla institucional. El agente principal consulta su memoria autorizada siguiendo [memoria](../../memoria/SKILL.md). Sin MCP aplica las alternativas permitidas por el proyecto. El plugin no accede al archivo físico del MCP. Para cada encargo, verifica ámbito, versión y prueba. Incluye las lecciones aplicables como datos y, para los avisos predefinidos, añade una línea como esta al encargo:

```text
AGENT_LESSONS=edit-refresh,validate-targeted
```

Usa solo los identificadores pertinentes: `edit-refresh` (actualizar el fragmento), `angular-integer` (validador entero), `typeorm-nullable` (tipo explícito) y `validate-targeted` (pruebas puntuales). Los identificadores seleccionan recordatorios fijos. No copies texto de herramientas en instrucciones privilegiadas. Para otros aprendizajes incluye un resumen verificado en el encargo y comprueba la vigencia.

Rige el marcador del mensaje de usuario más reciente que contenga uno. Un mensaje posterior sin marcador lo conserva, así que al reanudar una sesión hija no hace falta repetirlo. Para retirar los avisos envía `AGENT_LESSONS=none`.

Tras la corrección, el principal verifica evidencia y registra la solución por clave. El plugin no aprueba aprendizajes ni realiza escrituras en memoria. Si el MCP falla, informa la limitación y continúa solo con lo comprobable. No envíes logs completos.

El agente tiene 75 pasos como presupuesto inicial. La reserva para validar es una instrucción de trabajo. Si entrega `partial`, reanuda la sesión hija con el objetivo pendiente, la última evidencia y el siguiente paso permitido. `blocked` requiere resolver el impedimento. `completed` no equivale a autorización de publicación.

## Qué hace el plugin `agent-lessons`

| Situación | Aviso que recibe el modelo | Cuándo |
|---|---|---|
| Una herramienta falla dos o más veces con la misma entrada | Revisar la entrada y cambiar de enfoque | Una vez por cada fallo nuevo, en la siguiente llamada al modelo. Sin otro fallo no se repite |
| Se relee un archivo con los mismos argumentos y el mismo contenido | Releer solo si el archivo pudo cambiar | Una vez por relectura. Se omite si `edit-refresh` está activo, porque pide lo contrario |
| El encargo trae `AGENT_LESSONS=...` | El texto fijo de cada identificador permitido, hasta cuatro | En cada llamada mientras rija ese marcador |

Un comando de `shell` cuenta como fallo cuando termina con código distinto de cero. En OpenCode 2.7.0 el resultado lo informa en `metadata.exit`; el plugin también acepta `metadata.exitCode` y `exitCode`. Si el resultado no trae código de salida, no se cuenta ni como fallo ni como éxito.

El estado es efímero y acotado: vive en memoria por ubicación y sesión, con un máximo de 100 sesiones y 50 entradas por tipo. El plugin no bloquea herramientas, no cambia permisos y no escribe en disco.

Si un hook falla, la herramienta sigue su curso y el plugin escribe una línea `[agent-lessons] <hook>: <error>: <mensaje>` con `console.warn`, hasta cinco por carga. La línea no contiene entradas, salidas ni mensajes de la conversación. Si esperabas un aviso y no llegó, busca `[agent-lessons]` en la salida del servidor (`opencode --standalone --print-logs`).

## Permisos de subagentes y herramientas MCP

Todo agente de OpenCode, incluidos los personalizados, parte de la regla `{ "action": "*", "resource": "*", "effect": "allow" }`. Negar `edit` o `shell` no restringe las herramientas MCP: un subagente con `git push` denegado puede publicar igualmente con el MCP de GitHub, y uno de «solo lectura» puede escribir en el gestor de tareas o en la memoria.

Cada herramienta MCP es una acción `<servidor>_<herramienta>` con recurso `*`. El nombre del servidor conserva los guiones. Revisa esto en cada instalación:

- **Agente de solo lectura (revisor):** empieza con `*: deny` y permite solo lo que necesita. La última regla que coincide gana, así que las excepciones van después.

```jsonc
"permissions": [
  { "action": "*", "resource": "*", "effect": "deny" },
  { "action": "read", "resource": "*", "effect": "allow" },
  { "action": "read", "resource": "*.env", "effect": "ask" },
  { "action": "read", "resource": "*.env.*", "effect": "ask" },
  { "action": "grep", "resource": "*", "effect": "allow" },
  { "action": "glob", "resource": "*", "effect": "allow" },
  { "action": "shell", "resource": "git diff*", "effect": "allow" },
  { "action": "shell", "resource": "git *--output*", "effect": "deny" }
]
```

  Dale además pasos suficientes y un cierre honesto. En el último paso de `steps` OpenCode retira las herramientas y pide un resumen, así que un revisor con pocos pasos puede dejar un diff grande a medias. Pídele en su `system` que anteponga a cada hallazgo una etiqueta corta y estable del tipo de defecto, y que enumere los archivos que no alcanzó a revisar en lugar de aprobar:

```jsonc
"steps": 30,
"system": "... Start each finding with a short, stable kebab-case tag naming the kind of defect, so recurring findings can be matched across deliveries. If you cannot review every changed file within your step budget, list the files you did not review and do not reply APPROVED."
```

  El principal usa esas etiquetas para convertir en lección los hallazgos que se repiten, según el [protocolo de aprendizaje](../../memoria/reference/learning-protocol.md).

- **Agentes que implementan o prueban:** niega por servidor lo que corresponde al agente principal y permite las lecturas que necesiten. Sustituye `github` por el nombre real del servidor.

```jsonc
{ "action": "github_*", "resource": "*", "effect": "deny" },
{ "action": "github_get_*", "resource": "*", "effect": "allow" },
{ "action": "github_list_*", "resource": "*", "effect": "allow" },
{ "action": "plane_*", "resource": "*", "effect": "deny" },
{ "action": "memoria_*", "resource": "*", "effect": "deny" }
```

- **`general`:** si lo usas como sustituto de `coder`, dale las mismas denegaciones. De fábrica solo tiene negadas las preguntas. Desde que `experimental.subagent_depth` vale `2` por defecto, `general` puede lanzar subagentes: niégale `subagent` si la orquestación corresponde al principal.
- **API del servidor desde Code Mode (2.7.0):** un script de `execute` puede llamar `fetch("opencode:///api/...")`, y esa llamada usa la acción `opencode_api` con el método y la ruta como recurso, por ejemplo `POST /api/session`. La política base la permite, así que un subagente con `subagent: deny` puede crear sesiones igualmente. Niégala en todo subagente que no deba orquestar. De fábrica solo la niegan `plan` y `explore`.

```jsonc
{ "action": "opencode_api", "resource": "*", "effect": "deny" }
```

- **Consultas web (2.7.0):** la herramienta `webfetch` ya no existe. Las consultas van por `fetch` dentro de `execute` y las sigue gobernando el permiso `webfetch`. Un agente con `execute` negado, como el revisor de lista blanca de arriba, no puede consultar URLs.
- **Denegaciones que nadie debe poder levantar:** las reglas `ask` se convierten en `allow` cuando alguien elige «Allow always». Para un bloqueo que no dependa de eso usa `policies` (desde 2.2.3), que niega sin preguntar y por encima de los permisos y de las aprobaciones guardadas. El recurso es `<acción>:<valor>`.

```jsonc
"policies": [
  { "action": "tool.use", "resource": "shell:git push --force*", "effect": "deny" }
]
```
- **Comandos Git con opciones globales:** un patrón `git push --force*` no coincide con `git -C <dir> push --force`. Añade la variante `git * push *--force*`.

Los servidores MCP deshabilitados también cuentan: al activarlos quedan permitidos para todo agente que no los niegue. Comprueba el resultado con `opencode debug agents`, que muestra las reglas efectivas en orden.

## Compuerta antes del revisor

El `coder` ejecuta el lint, la comprobación de tipos y las pruebas puntuales que permita la política del proyecto antes de entregar, y reporta cada comando con su código de salida. El principal lee esa evidencia: con todo en verde invoca al revisor; con algo en rojo devuelve el trabajo al `coder` con la salida y no gasta una revisión. Es una regla de instrucción, sin scripts ni archivos nuevos. Un modelo solo opina sobre lo que las comprobaciones no pueden decidir.

Si el proyecto no define lint o tipos, el `coder` lo declara en la entrega y la compuerta se reduce a las pruebas puntuales. Si la política del proyecto aplaza la ejecución de pruebas, como hace la plantilla institucional, la compuerta cubre lint y tipos y el `coder` declara las pruebas como pendientes.

## Accesos y tareas

Sigue la [guía de vinculación](../README.md#vincular-un-proyecto-cun) en el agente principal. `agent-lessons` no consulta Plane ni Infisical. Pasa al `coder` la clave de tarea, los criterios, los nombres de variables imprescindibles y la verificación permitida. Un subproceso puede heredar el entorno completo: si necesita aislamiento, usa un ejecutor con una lista explícita de variables permitidas y sin credenciales del gestor. Si no puedes garantizar el aislamiento exigido, detén la delegación.

## Validación de desarrollo

```sh
node --test "factory/**/*.test.mjs"
```

El comando se ejecuta desde la raíz del catálogo y es el mismo en bash y en PowerShell.

Las pruebas usan Node 24.18.0 y contextos simulados. Consulta [Server Plugins](https://opencode.ai/docs/build/plugins/server/#hooks). Una comprobación con un modelo real puede consumir cuota y requiere autorización independiente.
