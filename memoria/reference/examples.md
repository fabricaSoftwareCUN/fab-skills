# Ejemplos para agentes

- Angular 22: si una compilación confirma que `Validators.integer` no está disponible, busca el validador entero del proyecto. Confirma límites y decimales con pruebas antes de recomendarlo.
- TypeORM: si falla la carga de metadatos para una unión nullable, contrasta el tipo explícito de columna con el esquema y repite la prueba de metadatos. No generalices entre versiones sin evidencia.
- Edición fallida: relee el segmento actual antes de reintentar. Una coincidencia perdida por edición concurrente suele ser transitoria; no guardes el contenido.
- Reanudación: si queda una prueba pendiente, entrega su nombre, el cambio y el siguiente paso permitido. Evita duplicar la investigación inicial.
