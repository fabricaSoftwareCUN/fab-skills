# Hooks y memoria para OpenCode

Como desarrollador de la fábrica quiero reutilizar soluciones verificadas y retomar encargos acotados con evidencia en Windows y Linux, conservando mi configuración.

- R1. El agente copia o crea directamente los archivos de `hooks` y `coder` de 75 pasos siguiendo la guía. Sin instalador. Comparar antes de editar, repetir sin duplicar, preservar archivos ajenos y resolver conflictos con el usuario.
- R2. Ante dos fallos equivalentes de herramienta en la misma sesión, orientar el siguiente intento. Distinguir fallos de comando y éxito técnico. Limpiar al recuperarse. Evitar repeticiones de lectura innecesarias sin impedir releer.
  - Para lecturas con los mismos argumentos, comparar `output` o, en su ausencia, `content` (texto o arreglo). Ignorar los metadatos de la llamada. Un cambio de contenido establece una nueva referencia; sin contenido comparable, omitir el aviso.
- R3. El principal administra el MCP memoria por proyecto. Delegar hasta cuatro lecciones verificadas como datos; incorporar solo recomendaciones de catálogo por identificador permitido. Sin MCP se conserva la ejecución básica. Ningún log, secreto o prompt se persiste ni se convierte en instrucción.
- R4. El coder comprueba su alcance, reserva capacidad para validar y devuelve estado, evidencia, bloqueos y próximo paso. Ningún hook cambia permisos, aprueba operaciones o simula verificaciones.
- R5. Incluir guía de réplica para IA, pruebas reproducibles y matriz Windows/Linux. Sin telemetría ni cambios automáticos en instalaciones existentes.
- R6. El protocolo de implementación, memoria y reanudación funciona copiando un único Markdown en el archivo de instrucciones del asistente, incluso sin OpenCode, MCP, Node, skills ni subagentes. Solo persiste datos con autorización.
