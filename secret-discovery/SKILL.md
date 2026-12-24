---
name: secret-discovery
description: Resuelve referencias de acceso no sensibles por repositorio. Antes de pedir una variable resuelve su nombre y ámbito, valida la referencia recordada y busca de forma acotada en entorno o Infisical según política. Guarda y relee referencias verificadas y los IDs reales de proyecto y tareas de Plane sin divulgar credenciales.
license: MIT
---

# Descubrimiento de accesos por repositorio

Resuelve dónde está autorizado obtener una variable y con qué identidad, sin pedir valores en el chat, sin volcar secretos y sin compartirlos con subagentes. Funciona con Markdown portátil: sin servicios, sin instalador y sin delegación.

## Cuándo activarse

- Antes de pedir al usuario una variable de entorno o un secreto de Infisical.
- Al retomar una tarea y necesitar confirmar los accesos autorizados del repositorio.
- Al registrar o reconciliar los IDs reales del proyecto y de cada tarea de Plane vinculada.

## Instrucciones

### Resolver antes de pedir

1. **Resuelve nombre y ámbito.** Determina qué variable necesitas y a qué repositorio y ambiente pertenece. No uses una referencia recordada sin validarla contra el contrato.
2. **Valida la referencia recordada.** Si existe una referencia previa, comprueba que coincida el repositorio, el ámbito y el proveedor. No mezcles ámbitos ni uses la memoria como autorización.
3. **Busca de forma acotada.** Consulta solo el origen que indique la política: variables de entorno del proceso o Infisical. No hagas volcados amplios ni enumeres más de lo necesario.
4. **Ante denegación, detente.** Si el acceso está denegado o falta el permiso, no insistas ni cambies de origen por tu cuenta. Informa el bloqueo.
5. **Nunca solicites valores en el chat, nunca imprimas secretos, nunca los pases a subagentes.** Trabaja solo con metadatos no sensibles.

### Guardar y releer por repositorio

- Guarda y relee por repositorio las referencias verificadas y los IDs reales del proyecto y de cada tarea de Plane vinculada, incluso si ya existían. Confirma que sigan siendo los mismos antes de reutilizarlos.
- No inventes IDs, no mezcles ámbitos y no uses la memoria como autorización. Una referencia recordada es evidencia a validar, no permiso para ejecutar.
- Separa los metadatos de acceso (proveedor, variable, ámbito) de los IDs de proyecto y tarea de Plane. Son datos distintos con ciclo de vida distinto.

### Continuidad y reconciliación

- Ante una desconexión, conserva solo la continuidad local permitida y reconcilia contra el estado actual antes de escribir.
- Este flujo es Markdown portátil: funciona sin servicios, sin instalador y sin subagentes.

## Contrato de metadatos

El contrato de `fab-skills` está en `specs/plane-secrets/contracts/reference.schema.json`. Cuando solo tengas esta skill, aplica la tabla y las combinaciones de la referencia local. Verifica la fecha real y el contenido de cada campo: el esquema por sí solo no detecta secretos disfrazados de metadatos.

| Campo | Uso |
|-------|-----|
| `repository` | Repositorio propietario en forma `propietario/nombre`. |
| `kind` | Tipo de referencia: `access`, `project` o `task`. |
| `verifiedAt` | Fecha y hora UTC de la última verificación, `YYYY-MM-DDTHH:mm:ssZ`. |
| `provider` | Origen del acceso: `environment` o `infisical`. |
| `variable` | Nombre de la variable, sin valor. |
| `storeProject` | Proyecto de Infisical (UUID). |
| `environment` | Ambiente obligatorio para ambos proveedores de acceso. |
| `path` | Ruta del secreto en Infisical. |
| `workspace` | Workspace de Plane. |
| `project_id` | UUID del proyecto de Plane. |
| `identifier` | Identificador del proyecto de Plane. |
| `work_item_id` | UUID de la tarea de Plane. |
| `key` | Clave legible de la tarea de Plane. |

## Ejemplo práctico

Escenario ficticio: el repositorio `fabrica/tienda-front` necesita la variable pública de entorno `NG_APP_API_URL`.

1. Resuelves nombre (`NG_APP_API_URL`) y ámbito (`fabrica/tienda-front`, ambiente `dev`).
2. Validas la referencia recordada. Existe una entrada `kind: access`, `provider: environment`, `environment: dev`, `variable: NG_APP_API_URL` para ese repositorio; coincide el ámbito y el proveedor.
3. Buscas de forma acotada en las variables de entorno del proceso. Si está, la usas sin imprimir su valor. Si falta, detienes el flujo y lo informas.
4. Si la política indicara Infisical, la referencia sería `provider: infisical` con `storeProject`, `environment` y `path` completos, y recuperarías el valor nombrado sin volcar el almacén.

Para registrar el avance en Plane, guardas por separado las entradas `kind: project` y `kind: task` con los IDs reales del workspace, el proyecto y cada tarea vinculada. No inventes IDs ni mezcles los metadatos de acceso con los IDs de Plane.

## Límites

- No valores, no credenciales, no datos personales.
- Usa solo el cliente y destino aprobados para la consulta necesaria. No sigas redirecciones con credenciales ni envíes valores a herramientas que los devuelvan al modelo.
- No escrituras fuera del alcance autorizado del repositorio.
- Sin cuentas reales en los ejemplos.

## Referencia local

| Archivo | Descripción |
|---------|-------------|
| [reference.md](./reference/reference.md) | Contrato de metadatos, casos de uso y límites del descubrimiento de accesos. |
