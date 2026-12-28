# Referencia de descubrimiento de accesos

Contrato de metadatos no sensibles y reglas de resolución por repositorio. Solo Markdown portátil: sin servicios, sin instalador y sin subagentes.

## Contrato

El contrato cerrado vive en `specs/plane-secrets/contracts/reference.schema.json` en el catálogo. Cada entrada lleva los campos comunes y solo los de su variante. Rechaza todo campo adicional (`additionalProperties: false`), valores de secretos y mezclas de variantes. Son exactamente 6 campos para entorno, 8 para Infisical, 6 para proyecto y 8 para tarea.

Si validas con JSON Schema 2020-12, exige comprobación de formatos `uuid` y `date-time`. Con Ajv 2020 registra `ajv-formats` antes de compilar en modo estricto y activa `validateFormats`. Sin validador confirma los grupos hexadecimales 8-4-4-4-12 y la fecha real en UTC.

### Campos comunes

- `repository`: repositorio propietario en forma `propietario/nombre`.
- `kind`: `access`, `project` o `task`.
- `verifiedAt`: fecha real en UTC, `YYYY-MM-DDTHH:mm:ssZ`.

### kind: access

Referencia de acceso no sensible.

- `provider: environment`: requiere `variable` y `environment`. Distingue desarrollo de producción incluso si el nombre coincide. Si desconoces el ambiente, acláralo antes de persistir.
- `provider: infisical`: requiere `variable`, `storeProject`, `environment` y `path`.

### kind: project

Identidad real de un proyecto de Plane.

- Requiere `workspace`, `project_id` y `identifier`.

### kind: task

Identidad real de una tarea de Plane vinculada a un proyecto.

- Requiere `workspace`, `project_id`, `identifier`, `work_item_id` y `key`.

## Ejemplo: conectar Plane

El orden es fijo: primero el almacén de secretos, después el entorno.

1. Identifica los nombres en la configuración documentada o `.env.example`. Busca primero en Infisical: confirma la instancia y organización con el equipo, el perfil activo y el proyecto enlazado. Revalida ambiente y carpeta; si hay varias coincidencias pide la ubicación lógica. No recorras toda la organización. Usa la operación de lectura por nombre del cliente compatible con la instancia. Restringe la consulta al proyecto, ambiente y carpeta confirmados; excluye importaciones, expansión y recursión. No ejecutes una orden que imprima la respuesta en la terminal.
2. Solo si el proyecto no tiene almacén o el nombre no existe en él, comprueba el entorno del proceso. Si se permite consultar un `.env` local, comprueba únicamente la presencia de esos nombres sin cargar ni ejecutar su contenido. En PowerShell usa `[bool]$env:PLANE_API_KEY` y en Bash `test -n "${PLANE_API_KEY:-}"`. Repite para `PLANE_WORKSPACE_SLUG`. La presencia no demuestra acceso. Una denegación del almacén (403) no habilita este paso.
3. Entrega el valor dentro del proceso autorizado al cliente HTTPS mediante el encabezado `X-API-Key`. Desactiva trazas y redirecciones. Devuelve solo el resultado de `GET /api/v1/users/me/` y confirma acceso al espacio solicitado antes de guardar la referencia. Si no hay un canal seguro para consumir el secreto, pide la inyección externa y detente.
4. Si falta la variable, pide configurarla fuera del chat. Ante 401 solicita revisar la sesión; ante 403 detente sin probar otros perfiles. Ante 404 comprueba ruta y compatibilidad de versiones en la documentación de la instancia antes de concluir que falta el secreto. Respeta la espera indicada ante 429.

## Reglas de persistencia

- Guarda y relee por repositorio. Reconcilia antes de escribir.
- Separa los metadatos de acceso de los IDs de Plane.
- No inventes IDs ni uses la memoria como autorización.

## Continuidad

Ante desconexión, conserva solo la continuidad local permitida y reconcilia contra el estado actual antes de escribir. El flujo funciona sin servicios, sin instalador y sin subagentes.

## Límites

No almacenes valores, identidades personales, direcciones con credenciales ni rutas privadas. Si la ubicación es sensible, omite la referencia completa y comunica el límite.
