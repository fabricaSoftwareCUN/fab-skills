---
name: proyectos-tareas-cun
description: Administración de workspaces en la instancia Plane de proyectos.cunapp.pro. Usa esta skill para gestionar proyectos, work items, ciclos, módulos, páginas, epics, labels, estados, milestones y demás recursos del workspace, incluida la gestión de desarrollo CUN implícita cuando el contexto lo requiera.
license: MIT
---

## Alcance

Usa esta skill para operar Plane en `proyectos.cunapp.pro` cuando el usuario pida consultar, crear, actualizar, cerrar o reconciliar proyectos, tareas, ciclos, módulos, páginas, epics, labels, estados o milestones.

También aplica cuando el desarrollo CUN implícito requiera coordinar trabajo en Plane sin que el usuario nombre la herramienta.

No inventes endpoints, IDs, proyectos, tareas ni convenciones. Si falta un dato obligatorio o existe ambigüedad, pregunta antes de escribir.

---

## Contrato normalizado de referencia

Usa solo referencias verificadas por repositorio. Campos permitidos:

| Campo | Uso |
|-------|-----|
| `repository` | Repositorio dueño de la referencia. |
| `kind` | `access`, `project` o `task`. |
| `verifiedAt` | Fecha de verificación UTC, `YYYY-MM-DDTHH:mm:ssZ`. |
| `workspace` | Workspace Plane verificado. |
| `project_id` | UUID real del proyecto. |
| `identifier` | Identificador corto del proyecto. |
| `work_item_id` | UUID real del work item. |
| `key` | Clave legible de la tarea. |

Reglas:
- Recupera primero con `search_nodes`.
- Crea con `create_entities` si falta; si existe, agrega solo hechos nuevos con `add_observations`. Usa las claves estables de `memoria`. Si el servicio no está disponible, informa la falta de persistencia y no inventes vinculaciones.
- Después verifica con `open_nodes`.
- Para un proyecto preexistente, registra o actualiza la referencia aunque todavía no exista tarea.
- Para cada tarea, registra o actualiza su referencia verificada con `workspace`, `project_id`, `identifier`, `work_item_id`, `key`, `repository`, `verifiedAt` y `kind=task`.

---

## Prerequisitos

Esta skill requiere dos referencias configuradas fuera del chat:

1. `PLANE_API_KEY`: referencia verificada al secreto de API Key de Plane.
2. `PLANE_WORKSPACE_SLUG`: slug del workspace a administrar.

El valor real de `PLANE_API_KEY` nunca se solicita en el chat, nunca se vuelca en logs y nunca se comparte con subagentes.

---

## Configuración

| Parámetro | Valor |
|-----------|-------|
| Base URL  | `https://proyectos.cunapp.pro/api/v1/` |
| Workspace | Referencia `PLANE_WORKSPACE_SLUG` |
| API Key   | Referencia `PLANE_API_KEY` |

Antes de ejecutar cualquier operación, valida que ambas referencias estén resueltas por el agente principal con `secret-discovery` y `memoria`. Si falta una referencia, está revocada o no puede verificarse, detén el proceso y reporta el bloqueo.

---

## Reglas de acceso y continuidad

- Resuelve nombres y ámbitos antes de pedir o usar una variable. Busca primero en el almacén de secretos (Infisical) y después en el entorno, como indica `secret-discovery`.
- Usa solo referencias verificadas por repositorio; no uses la memoria como autorización.
- Conserva continuidad local permitida ante desconexión y reconcilia antes de escribir.
- El Markdown portátil funciona sin servicios, instalador ni subagentes.
- Ante denegación de acceso, detente. No fuerces credenciales ni cambios de permisos.

---

## Instancia self-hosted

> **ADVERTENCIA**: Esta instancia es self-hosted en `proyectos.cunapp.pro`.
>
> - **NO** usar `api.plane.so` ni ninguna URL del SaaS oficial de Plane.
> - **NO** existen endpoints de work-items a nivel workspace. Rutas como `/workspaces/{slug}/issues/` o `/workspaces/{slug}/work-items/` devuelven `Page not found`.
> - Los work-items **siempre** requieren un `project_id` en la ruta: `/workspaces/{slug}/projects/{project_id}/work-items/`.

---

## Autenticación

Incluir en el header de cada request:

```text
X-API-Key: <PLANE_API_KEY>
```

En ejemplos y documentación usa siempre el placeholder `<PLANE_API_KEY>`. No incluyas valores reales ni comandos que impriman la clave.

---

## Verificación de conexión

Antes de cualquier operación, valida que la referencia de API key y la URL sean correctas con `GET /api/v1/users/me/`.

- **200**: conexión válida, proceder.
- **401**: credencial ausente, inválida o expirada. Detente y solicita una nueva referencia verificada por el canal autorizado.
- **403**: acceso denegado con credencial válida. Detente y reporta falta de permiso.
- **429**: límite de peticiones. Detente, respeta `X-RateLimit-Reset` y reintenta después.
- **Otro código**: problema de red o URL incorrecta.

Si la verificación falla, **no continuar** con otras operaciones.

---

## Ciclo de vida operativo

| Fase | Acción requerida |
|-------|------------------|
| 1. Descubrimiento | Confirma alcance real. Solo recorre todos los proyectos cuando el usuario lo pida explícitamente a nivel workspace; normalmente reduce por remoto, ID o referencia verificada. |
| 2. Identidad remota | Relee el proyecto o tarea remoto antes de escribir. Usa IDs reales existentes o recién creados. |
| 3. Persistencia | Aplica el contrato anterior a proyectos y tareas confirmados. Repite tras verificar cada alta. |
| 4. Escritura autorizada | Solo el principal escribe. Ningún subagente persiste cambios en Plane ni en memoria. |
| 5. Confirmación | Pide confirmación explícita antes de asignar responsables, cambiar fechas o prioridad, crear proyectos o ciclos, cancelar o eliminar. |
| 6. Escritura remota | Aplica solo el cambio autorizado y mínimo. |
| 7. Relectura posterior | Vuelve a leer el recurso remoto para confirmar el estado final. |
| 8. Cierre | Cierra solo con evidencia, política de entrega cumplida y referencia verificada. |

---

## Flujo operativo recomendado

Para una entrega, resuelve primero el proyecto por ID verificado o por su identificador dentro del workspace. Busca la tarea por la clave facilitada o vinculada a la rama. Si falta, compara objetivo y alcance en las páginas del proyecto. Un título similar no basta para decidir. Consulta `states/` del proyecto para mapear inicio, revisión y cierre a estados reales. Usa `PATCH` del work item únicamente para campos autorizados. Registra bloqueos, pruebas, commit y PR en `comments/` cuando cambie el hito; comprueba si ya hay un comentario equivalente. No publiques logs ni información sensible.

Solo si el usuario solicita todas sus tareas del workspace:

1. Verificar conexión con `GET /api/v1/users/me/` y obtener el `id` del usuario.
2. Listar proyectos con `GET /api/v1/workspaces/{slug}/projects/`.
3. Para cada proyecto, listar work-items: `GET /api/v1/workspaces/{slug}/projects/{project_id}/work-items/`.
4. Filtrar por `assignees` que contenga el `id` del usuario.

No existe un endpoint global para "todas las tareas del workspace". Siempre se itera por proyecto.

---

## Reglas de uso estrictas

- Para crear una tarea, si falta responsable, fechas, módulo o etiquetas, suspende el alta y pide los datos faltantes en una sola pregunta. Esto no bloquea la lectura de tareas existentes.
- Al redactar la Descripción, utiliza un tono profesional y desglosa la tarea en puntos clave. El objetivo es que cualquier persona ajena al contexto pueda entender qué se debe hacer solo con leer el texto generado.
- Descubre gestor, proyecto y tarea antes de crear o cerrar trabajo.
- Valida la identidad del proyecto y de la tarea con IDs reales existentes o recién creados.
- Evita duplicados: busca por nombre, clave y contexto antes de crear.
- Ante ambigüedad o datos faltantes, pregunta.
- Gestiona solo hitos autorizados y conserva evidencia suficiente para cerrar.

---

## Paginación y deduplicación

Parámetros opcionales:

* `per_page`: Número de items por página (default 100, max 100).
* `cursor`: Cursor para navegación entre páginas.

Sigue el cursor de respuesta hasta agotar las páginas del ámbito seleccionado. Descarta repeticiones por `id` entre páginas. Si la lectura queda incompleta o el cursor se repite, no crees una tarea basándote en esa búsqueda.

---

## Rate Limiting

* 60 requests por minuto.
* Headers de respuesta: `X-RateLimit-Remaining` y `X-RateLimit-Reset`.

---

## Concurrencia y recuperación

- Antes de escribir, relee el estado remoto actual.
- Si hay cambios concurrentes, detente y reconcilia.
- Si un `POST` queda con resultado desconocido, no asumas éxito ni dupliques el recurso.
- Recupera por lectura de estado, búsqueda acotada y reconciliación antes de reintentar.
- Conserva continuidad local permitida y reconcilia antes de escribir tras una desconexión.

---

## Cierre de rama, PR y QA

Cuando el trabajo pertenezca a una rama con PR:
- Cierra en Plane solo después de evidencia real de cierre.
- Respeta la política de entrega y la verificación puntual aplicable.
- Si el cierre depende de QA, PR o promoción, no lo marques como terminado antes de esa evidencia.

---

## Referencia local

| Archivo | Descripción |
|---------|-------------|
| [endpoints.md](./reference/endpoints.md) | Referencia completa de endpoints organizados por recurso. |

## Referencia externa

Documentación oficial: https://developers.plane.so/api-reference/introduction
