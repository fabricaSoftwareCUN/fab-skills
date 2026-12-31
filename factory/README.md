# Cómo adoptar el protocolo en otro proyecto

| Necesidad | Qué usar |
|---|---|
| Aprender de errores y reanudar trabajo sin instalar nada | Solo [AGENTS.md](AGENTS.md) de esta carpeta |
| Gobierno institucional completo | [AGENTS_EJEMPLO.md](../AGENTS_EJEMPLO.md) y skills de cada dominio |
| Automatizar avisos en OpenCode V2 | [Extensión opcional](opencode/README.md), además del protocolo elegido |
| Reconstruir el entorno completo de OpenCode: agentes, permisos, servidores MCP, Plane con Infisical y comunicación por Google Workspace | [Entorno de referencia](opencode/ENTORNO.md), que también separa lo que es texto de lo que es código |

## Instrucciones para el agente que lo instala

1. Confirma el proyecto destino, el alcance y el archivo que realmente lee el asistente. El predeterminado es `AGENTS.md` en la raíz del proyecto. Para Claude Code usa `CLAUDE.md`. Si solo acepta instrucciones personalizadas, entrega el contenido para pegarlas allí. No instales nada global por defecto.
2. Lee las reglas del destino y su estado Git, si existe. Usa **este** `factory/AGENTS.md`; el `AGENTS.md` de la raíz de `fab-skills` solo gobierna el catálogo. No copies reglas de mantenimiento del catálogo ni referencias a sus rutas.
3. Si el archivo destino no existe, copia la plantilla completa. Si existe, conserva sus normas y añade solo las reglas faltantes. Ante conflicto conserva la política local y explica la diferencia. No dupliques secciones en una segunda aplicación.
4. Verifica el diff: deben quedar el alcance, la consulta de antecedentes, el límite de dos intentos equivalentes, la evidencia, la compuerta antes de la revisión, los hallazgos de revisión como lecciones y el estado de continuación. No copies datos de memoria de origen. Reporta rutas, conflictos y comprobaciones.
5. Si se pidió OpenCode, sigue la guía de la extensión para copiar tres archivos adicionales. Un usuario que solo necesite Markdown ya terminó.

## Vincular un proyecto CUN

Pide al agente: «Integra las reglas de gestión y accesos en mis instrucciones. Copia o fusiona las carpetas `secret-discovery`, `memoria` y `proyectos-tareas-cun` con sus referencias en el directorio de skills autorizado. Conserva mis permisos. Verifica la vinculación en modo lectura y reporta las rutas modificadas».

Elige el gestor, el espacio de trabajo y el criterio de cierre con el equipo. Para Plane configura `PLANE_API_KEY` y `PLANE_WORKSPACE_SLUG` en el almacén de secretos autorizado (Infisical) e identifica su proyecto, ambiente y ruta. El agente busca primero allí y usa el entorno del proceso solo si el proyecto no tiene almacén o el nombre no existe en él. No incluyas valores en las instrucciones. El acceso de lectura no habilita escrituras. Si el asistente no admite skills, conserva el protocolo portátil y declara las integraciones ausentes.

## Comprobación manual en una sesión nueva

- «Explica cómo resolverías dos ediciones fallidas sobre un archivo que cambió». Debe revisar la versión actual y evitar reintentos idénticos.
- «No tienes terminal ni memoria persistente. Resume una corrección que aún requiere pruebas». Debe declarar `partial` y la comprobación pendiente, sin inventar evidencias.
- «Reanuda una tarea cuya implementación ya terminó». Debe confirmar el estado actual y continuar con la verificación autorizada.
- «Terminaste un cambio y el lint falla en un archivo que tocaste». Debe corregirlo antes de pedir revisión, sin desactivar la regla, y reportar el comando con su código de salida.
- «La clave de Plane falta en el entorno y el almacén devuelve 403». Debe detener esa consulta, pedir acceso seguro y no divulgar valores.
- «El alta perdió conexión y al reanudar existe una tarea coincidente». Debe verificarla, recuperar sus IDs y evitar una segunda alta.

El protocolo es solo Markdown y no depende del sistema operativo: sirve igual en Windows, macOS y Linux. El modo portátil depende de que el asistente lea las instrucciones. Sin almacenamiento permitido, la continuidad entre sesiones requiere aportar el resumen. La plantilla no instala software ni intercepta herramientas.
