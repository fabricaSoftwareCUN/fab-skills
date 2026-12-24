# Cuándo aprender de un error

1. **Candidato temporal:** identifica síntoma, alcance, versión y comprobación fallida. No guardes el log. Si se repite, revisa el estado actual y prueba una hipótesis distinta.
2. **Validación:** reproduce, aísla la causa, corrige y repite la comprobación pertinente. Si la corrección sigue sin prueba, informa `partial` o `blocked`. El éxito de la herramienta no prueba el éxito del comando.
3. **Registro:** solo si es reutilizable, registra la lección validada una vez. Prefiere una prueba de regresión cuando el defecto sea determinista. Evita guardar indisponibilidad temporal o un error de digitación.
4. **Vigencia:** al cambiar la tecnología, comprueba compatibilidad. Si una solución deja de aplicar, registra su sustitución y el motivo. Ante observaciones incompatibles de vigencia incierta, omite la recomendación.
5. **Promoción:** para compartir entre equipos prepara un ejemplo mínimo desensibilizado y solicita revisión en el catálogo. No publiques automáticamente.
