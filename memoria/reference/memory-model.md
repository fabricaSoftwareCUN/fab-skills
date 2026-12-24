# Modelo de lección

Clave estable: `<proyecto>:lesson-<tecnologia>-<sintoma>`. En MCP usa tipo `lesson` y observaciones con fecha ISO, estado, versión, condición, causa, solución y evidencia. Una observación posterior de sustitución invalida la anterior y referencia la nueva clave. No dupliques una solución idéntica.

## Referencias de acceso y tareas

Además de las lecciones, la memoria guarda referencias no sensibles verificadas. Separa siempre los metadatos de acceso de los IDs de Plane:

- Metadatos de acceso: proveedor (`environment`, `infisical`), variable, ámbito. Sin valores ni credenciales.
- IDs de Plane: workspace, `project_id`, `identifier`, `work_item_id`, `key` por tarea vinculada.

Usa claves estables bajo el prefijo exacto del repositorio y comprueba `repository` (`propietario/nombre`) en cada lectura:

- `<repo>:access:<servicio>:<ambiente>:<variable>` para la ubicación autorizada. Si cambia de proveedor, invalida la ubicación anterior y vuelve a verificar.
- `<repo>:plane:<workspace>:<project_id>` para el proyecto, incluso sin tareas.
- `<repo>:plane:<workspace>:<project_id>:<work_item_id>` para cada tarea. Vincula la tarea al proyecto mediante `pertenece_a` si la relación no existe y compruébala al releer.

Registra `verifiedAt` en UTC (`YYYY-MM-DDTHH:mm:ssZ`). No dupliques observaciones iguales en cada consulta. Revalida contra la fuente antes de reutilizar; ante discrepancia suspende la escritura remota hasta reconciliar. Una referencia revocada queda sustituida. Nunca uses la memoria como autorización.

Los ámbitos de organización y producto solo pueden compartirse mediante vínculos aprobados explícitamente por el equipo y permitidos por el repositorio. Limita el vínculo al servicio y a los repositorios autorizados. Por defecto conserva el aislamiento; no leas otros prefijos ni copies referencias privadas a archivos versionados.

## Ejemplo de lección

En archivo autorizado usa una sección por clave. Ejemplo ficticio:

```md
## catalogo:lesson-parser-empty
2026-12-23 | validated | parser 1.2.0
Condición: entrada vacía. Causa: acceso al primer elemento sin comprobar longitud.
Solución: validar el tamaño antes de acceder.
Evidencia: prueba «empty input» falló antes y pasó después.
```

Solo `validated` vigente es reutilizable. `superseded`, `expired` y `rejected` se excluyen. `candidate` queda en la sesión. La versión más reciente aplicable manda; ante duda vuelve a verificar. Ante desconexión, conserva solo la continuidad local permitida y reconcilia contra el estado actual antes de escribir.
