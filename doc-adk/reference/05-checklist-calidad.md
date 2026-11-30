# 05 · Checklist de calidad antes de entregar

Marca cada punto. Si alguno falla, corrige `datos.js` y vuelve a ensamblar; si no se puede corregir, decláralo en `pendientes` y en el informe al dev.

## Estructura

- [ ] `docs/documentacion/datos.js` existe y es la única fuente editada (el HTML no se edita a mano).
- [ ] `docs/documentacion-<repo>.html` (o `-<agente>.html`) generado con `scripts/ensamblar.py` sin errores.
- [ ] Repo con varios agentes → un par `datos.js`/HTML por agente (`docs/documentacion/<agente>/datos.js`).
- [ ] No se modificó código del agente, diagramas, README ni otros archivos fuera de `docs/documentacion*`.

## Verdad y trazabilidad

- [ ] `meta.fuente.commit` = `git rev-parse --short HEAD` actual; `fecha` = fecha del commit o de la generación; `detalle` lista lo leído.
- [ ] Versiones de `meta.stack` copiadas de `pyproject.toml`/`requirements.txt`.
- [ ] El orden de `pipeline` coincide con `sub_agents`/el Workflow del código.
- [ ] Cada endpoint existe en el código, con método y ruta exactos; `espera.campos` son los que el código lee.
- [ ] Cada fila de `fallos` corresponde a una rama real del código.
- [ ] Códigos de `decisiones` = enums/constantes del código, sin inventados.
- [ ] Lo no comprobado contra un sistema real está marcado `ilustrativo` o en `pendientes`.
- [ ] Discrepancias README/diagramas/código registradas en `pendientes` (manda el código).

## Seguridad y privacidad

- [ ] No se leyó `.env` ni archivos de credenciales.
- [ ] `variables` solo tiene nombres; ningún valor secreto en `d`.
- [ ] Todos los datos de personas son ficticios (cédulas, nombres, correos `example.com`, teléfonos).
- [ ] Sin tokens, URLs con credenciales, ids reales de tickets ni correos institucionales reales.
- [ ] `ensamblar.py` no reportó datos sensibles.

## Verificación en navegador

Ábrelo servido por HTTP (o con doble clic) y comprueba:

- [ ] No aparece el aviso **«Datos inconsistentes»** y `window.__DOC_ADK_VALIDACION` es `[]`.
- [ ] Consola sin errores.
- [ ] Índice lateral con todas las secciones esperadas.
- [ ] Mapa: al hacer clic en un paso se iluminan sus servicios; el detalle muestra tipo/modelo/herramientas en vista Técnica.
- [ ] Vista **Simple** sin jerga; vista **Técnica** con rutas, claves y variables.
- [ ] Recorrido (si existe): cada escenario avanza hasta su final sin pasos vacíos.
- [ ] Playground (si existe): el ejemplo válido genera comandos y el inválido muestra el error esperado.
- [ ] Diagramas: «Ver aquí» y «Abrir ↗» cargan cada archivo (rutas relativas correctas).
- [ ] Tour guiado recorre todos sus pasos.
- [ ] Tema oscuro legible y ancho de celular (≈ 375 px) sin scroll horizontal.

## Informe final al dev

Resume en el chat:
1. Archivos creados/actualizados (rutas).
2. Secciones incluidas y omitidas (y por qué).
3. Lista de elementos `ilustrativo` y `pendientes` que conviene validar con el equipo.
4. Discrepancias encontradas entre código, README y diagramas.
5. Comando para regenerar: `python <ruta-skill>/doc-adk/scripts/ensamblar.py --datos docs/documentacion/datos.js --salida docs/documentacion-<repo>.html`.
