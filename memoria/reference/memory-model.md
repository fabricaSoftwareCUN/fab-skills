# Modelo de lección

Clave estable: `<proyecto>:lesson-<tecnologia>-<sintoma>`. En MCP usa tipo `lesson` y observaciones con fecha ISO, estado, versión, condición, causa, solución y evidencia. Una observación posterior de sustitución invalida la anterior y referencia la nueva clave. No dupliques una solución idéntica.

En archivo autorizado usa una sección por clave. Ejemplo ficticio:

```md
## catalogo:lesson-parser-empty
2026-12-23 | validated | parser 1.2.0
Condición: entrada vacía. Causa: acceso al primer elemento sin comprobar longitud.
Solución: validar el tamaño antes de acceder.
Evidencia: prueba «empty input» falló antes y pasó después.
```

Solo `validated` vigente es reutilizable. `superseded`, `expired` y `rejected` se excluyen. `candidate` queda en la sesión. La versión más reciente aplicable manda; ante duda vuelve a verificar.
