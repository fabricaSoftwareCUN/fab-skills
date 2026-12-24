# Extensión opcional de OpenCode V2

Para usar solo instrucciones, sigue [el modo portátil](../README.md). Esta extensión opcional añade avisos de ejecución y un subagente `coder` para OpenCode V2 (referencia: 2.6.7). En Windows y Linux el agente copia directamente tres archivos. No necesita ejecutar un instalador ni instalar dependencias del catálogo.

## Aplicación por un agente de IA

1. Confirma el proyecto y el alcance. Usa como destino **`<proyecto>/.opencode/`** por defecto. Para alcance global autorizado usa la ruta que devuelve `opencode debug paths config`. Comprueba `opencode --version` y revisa que el código de origen sea de confianza: el plugin se ejecuta en el servidor.
2. Compara los archivos de origen y destino antes de escribir. Revisa si `agents.coder` o `hooks` ya están definidos en `opencode.json` o `opencode.jsonc` del proyecto o globalmente. No imprimas sus contenidos. Evita rutas enlazadas que apunten fuera del alcance, configuraciones duplicadas y sobrescrituras. Si existe un `coder` personalizado, conserva el modelo, permisos y reglas más restrictivas; explica conflictos con `steps` y `system` antes de fusionar. Si no hay autorización para resolverlos, conserva el modo portátil.
3. Crea solo los directorios faltantes. Copia desde este catálogo o crea los archivos con el mismo contenido UTF-8 y saltos LF. Si son idénticos, omite la escritura.

| Origen en `fab-skills` | Ruta relativa al destino |
|---|---|
| [harness/opencode/agents/coder.md](agents/coder.md) | `agents/coder.md` |
| [harness/opencode/plugins/hooks/core.ts](plugins/hooks/core.ts) | `plugins/hooks/core.ts` |
| [harness/opencode/plugins/hooks/index.ts](plugins/hooks/index.ts) | `plugins/hooks/index.ts` |

4. Copia `core.ts` antes de `index.ts`. OpenCode descubre el directorio `plugins/hooks` automáticamente. No añadas otra entrada en JSONC ni copies las pruebas o el catálogo entero. Fusiona las reglas de memoria del perfil seleccionado en el archivo de instrucciones del proyecto si aún faltan.
5. Desde el proyecto destino, comprueba los archivos y la configuración efectiva. Filtra la salida para informar solo del agente y del plugin correspondientes.

```sh
opencode debug agents
opencode plugin list
```

Confirma `coder` en modo `subagent` con `steps: 75` o el límite aprobado por el equipo. El listado de paquetes puede omitir plugins locales. Si ocurre, comprueba en un proceso aislado `opencode --standalone --print-logs --log-level debug api get /api/plugin` si aparece la carga de `plugins/hooks/index.ts` y si hay errores. No compartas los logs completos. La detección del archivo no prueba el comportamiento del modelo. Consulta [carga de plugins locales](https://opencode.ai/docs/plugins/). No reinicies servicios compartidos sin autorización.

## Alcance y mantenimiento

Entrega un inventario: revisión de origen, destino, archivos creados, fusionados u omitidos, verificaciones y pendientes. Para actualizar, compara la revisión aplicada con el nuevo origen y preserva las personalizaciones. Para retirar, solicita autorización, identifica los archivos creados y revierte únicamente esos cambios. Si hay diferencias locales, detente antes de eliminar o reemplazar nada. Conserva el protocolo portátil salvo indicación expresa.

## Transferencia de conocimiento

Aplica el [protocolo](../AGENTS.md) o la plantilla institucional. El agente principal consulta su memoria autorizada siguiendo [memoria](../../memoria/SKILL.md). Sin MCP aplica las alternativas permitidas por el proyecto. El plugin no accede al archivo físico del MCP. Para cada encargo, verifica ámbito, versión y prueba. Incluye las lecciones aplicables como datos y, para los avisos predefinidos, añade una línea como esta al encargo:

```text
FAB_LESSONS=edit-refresh,validate-targeted
```

Usa solo los identificadores pertinentes: `edit-refresh` (actualizar el fragmento), `angular-integer` (validador entero), `typeorm-nullable` (tipo explícito) y `validate-targeted` (pruebas puntuales). Los identificadores seleccionan recordatorios fijos. No copies texto de herramientas en instrucciones privilegiadas. Para otros aprendizajes incluye un resumen verificado en el encargo y comprueba la vigencia.

Tras la corrección, el principal verifica evidencia y registra la solución por clave. El plugin no aprueba aprendizajes ni realiza escrituras en memoria. Si el MCP falla, informa la limitación y continúa solo con lo comprobable. No envíes logs completos.

El agente tiene 75 pasos como presupuesto inicial. La reserva para validar es una instrucción de trabajo. Si entrega `partial`, reanuda la sesión hija con el objetivo pendiente, la última evidencia y el siguiente paso permitido. `blocked` requiere resolver el impedimento. `completed` no equivale a autorización de publicación.

## Accesos y tareas

Sigue la [guía de vinculación](../README.md#vincular-un-proyecto-cun) en el agente principal. `hooks` no consulta Plane ni Infisical. Pasa al `coder` la clave de tarea, los criterios, los nombres de variables imprescindibles y la verificación permitida. Un subproceso puede heredar el entorno completo: si necesita aislamiento, usa un ejecutor con una lista explícita de variables permitidas y sin credenciales del gestor. Si no puedes garantizar el aislamiento exigido, detén la delegación.

## Validación de desarrollo

```sh
node --test harness/portable.test.mjs harness/opencode/tests/hooks.test.mjs harness/references.test.mjs
```

Las pruebas usan Node 24.18.0 y contextos simulados. Consulta [Server Plugins](https://opencode.ai/docs/build/plugins/server/#hooks). Una comprobación con un modelo real puede consumir cuota y requiere autorización independiente.
