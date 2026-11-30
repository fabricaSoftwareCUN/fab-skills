# 04 · Usar `docs/diagramas/` como contexto

En los proyectos ADK CUN los diagramas son **HTML autocontenidos con SVG inline** (generados con la skill `diagram-design` o con un generador propio). No hay `.mmd`, `.drawio` ni `.excalidraw`. Son la mejor fuente para entender rápido el flujo, las ramas de error y las integraciones: léelos **antes** de recorrer el código y úsalos para comprobar que tu `pipeline` no omite pasos.

## Qué puedes encontrar

| Archivo | Para qué sirve |
|---|---|
| `NN-*.html`, `dNN-*.html` | Un diagrama por tema: visión general, recepción/idempotencia, clasificación, integraciones, errores y alertas, cierre. |
| `index.html` | Índice de diagramas; a veces con tablas de variables, matriz de endpoints e interruptores. |
| `README.md` | Tabla de archivos y leyenda «Cómo leerlos» (forma = tipo de nodo, dirección = resultado, estilo de línea = camino feliz / error controlado / error inesperado). |
| `style-guide.md` | Tokens visuales; no aporta contenido funcional. |
| `build_diagramas.py`, `fuente/gen.py`, `svgkit.py` | Generadores: los HTML se producen desde aquí. |
| `_preview/*.png` | Capturas para miniaturas. |
| `.gitkeep` solo | No hay diagramas. |

## Cómo leerlos (sin navegador)

1. `README.md` e `index.html` primero: dan el mapa y la leyenda.
2. En cada HTML extrae, con `grep`/lectura parcial: `<title>`, `<h1>`/`<h2>`, textos de `<text>`/`<tspan>` del SVG (nombres de nodos y etiquetas de aristas), `aria-label`/`<desc>`, y las notas al pie.
   ```bash
   grep -oE "<title>[^<]+|<h[12][^>]*>[^<]+|<text[^>]*>[^<]+" docs/diagramas/02-pipeline-adk.html | sed 's/<[^>]*>//' | head -80
   ```
3. Si hay generador (`build_diagramas.py`, `gen.py`), suele ser más fácil leer sus estructuras de datos (listas de nodos/aristas) que el SVG.

## Qué hacer con lo que encuentras

- **Validar el pipeline**: cada nodo de paso del diagrama debe existir en `pipeline`; si el diagrama y el código difieren, **manda el código** y anótalo en `pendientes` («El diagrama 03 muestra un paso X que el código ya no tiene»).
- **Enriquecer fallos y decisiones**: las aristas de error del diagrama suelen nombrar códigos de resultado y rutas de escalamiento → contrástalos con el código y completa `endpoints[].fallos` y `decisiones`.
- **Sección `diagramas`**: una tarjeta por archivo (no incluyas `index.html` como tarjeta si solo es un índice; enlázalo en `documentos`). Campos:
  - `archivo`: ruta **relativa al HTML generado**, que vive en `docs/` → `"diagramas/00-vista-general.html"`.
  - `titulo`: del `<title>`/`<h1>`.
  - `simple`/`tecnica`: qué muestra y cuándo mirarlo.
  - `pasos`: ids de `pipeline` que cubre (crea el vínculo con el mapa).
  - `preview`: solo si existe la PNG (`"diagramas/_preview/00-vista-general.png"`).
  - `leyenda`: copia (en tus palabras) la leyenda del `README.md`.
- El visor «Ver aquí» abre el diagrama en un `<iframe>`; «Abrir ↗» lo abre en una pestaña. Ambos dependen de que el HTML generado siga en `docs/` junto a la carpeta `diagramas/`.

## Reglas

- **Nunca edites ni regeneres los diagramas** desde esta skill: algunos se producen con un generador y otros los mantiene el equipo. Si están desactualizados, repórtalo en `pendientes` y en el informe final.
- Si no hay diagramas (`.gitkeep` o sin carpeta), documenta desde el código, omite la sección `diagramas` y sugiere al dev crearlos con la skill `diagram-design` (sin hacerlo tú, salvo que lo pida).
- No copies los SVG dentro de `datos.js`: la documentación enlaza, no duplica.
