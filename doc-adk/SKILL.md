---
name: doc-adk
description: Genera la documentacion interactiva (un HTML autocontenido, vista Simple y Tecnica, mapa del flujo, servicios con request/response y fallos, decisiones, configuracion, despliegue, diagramas, FAQ y glosario) de un agente Google ADK de la Fabrica de Software CUN, a partir del codigo del proyecto y de docs/diagramas, y la guarda en docs/ del proyecto. Usala cuando un dev pida documentar un agente ADK, generar o actualizar la documentacion, preparar la entrega de un agente a otro equipo o refrescar la doc tras un cambio. No reemplaza README ni ADR; no edita codigo ni diagramas.
license: MIT
metadata:
  version: "1.0.0"
  alineacion: "2026-11-30"
---

# doc-adk — Documentación interactiva de agentes ADK

Produce, para un agente ADK, **una página HTML única, autocontenida y sin dependencias** (abre con doble clic, sin internet) pensada para que otro equipo entienda, opere y herede el agente. La página la pinta un **motor** fijo (`assets/motor.html`) a partir de **un solo archivo de datos** (`datos.js` → `window.AGENTE`) que tú escribes leyendo el código.

```
proyecto/
└── docs/
    ├── documentacion/
    │   └── datos.js                     ← fuente editable (lo único que escribes)
    ├── documentacion-<repo>.html        ← generado por scripts/ensamblar.py (no se edita)
    └── diagramas/                       ← existentes: se leen y se enlazan, nunca se tocan
```

Repo con varios agentes (p.ej. `agents/saldos_a_favor` y `agents/consulta_saldos`): `docs/documentacion/<agente>/datos.js` → `docs/documentacion-<agente>.html`, uno por agente.

## Cuándo usarla

- «Documenta este agente», «genera la documentación del ADK», «actualiza la doc», «prepara la entrega a soporte/otro equipo».
- Después de un cambio funcional en un agente que ya tiene `docs/documentacion/datos.js` (modo actualización).

No la uses para: crear o modificar el agente (skills `google-adk-cun` y `google-agents-cli-*`), dibujar diagramas (`diagram-design`), escribir README/ADR, ni para proyectos que no sean ADK.

## Reglas duras

1. **La verdad sale del código.** Cada afirmación técnica de `datos.js` se respalda en un archivo leído. Si el README, un diagrama y el código discrepan, **manda el código** y la discrepancia va a `pendientes`.
2. **Nunca leas `.env`** ni archivos de credenciales (`*.pem`, `credentials*.json`, `service-account*.json`). Variables: solo nombres, desde `.env.example`, `infra/variables.*.example` y `deploy.yml`.
3. **Datos de personas siempre ficticios** (cédula `1012345678`, `example.com`). Sin tokens, ids reales ni correos institucionales reales.
4. **No inventes**: un endpoint, campo, código de resultado o variable que no esté en el código no entra. Lo armado leyendo el código pero no visto en una corrida real se marca `ilustrativo`.
5. **Solo escribes en `docs/documentacion/` y `docs/documentacion-*.html`.** No toques código, tests, README, diagramas ni configuración. Nada de commits salvo que el dev lo pida.
6. **No edites el HTML generado** ni copies el motor a mano: siempre `datos.js` + `ensamblar.py`. Si el motor necesita cambiar, se cambia en la skill (`assets/motor.html`).
7. Respeta la política de despliegue CUN: la doc describe el despliegue, **no despliega** nada.

## Flujo de trabajo

Usa una lista de tareas visible con estas fases. Carga cada referencia **cuando llegues a su fase**, no antes.

### Fase 0 · Ubicar el proyecto y los agentes

- Confirma la raíz del repo (tiene `Dockerfile`, `requirements.txt`/`pyproject.toml`, `agents/` o `agent.py`).
- Localiza el/los `root_agent` (`grep -rn "root_agent\s*=" --include=*.py`, excluyendo `.venv`).
- Si existe `docs/documentacion/datos.js` → **modo actualización** (ver abajo).
- Si hay varios agentes y el dev no dijo cuál, pregunta: ¿todos o uno?

### Fase 1 · Inventario de fuentes

Carga `reference/02-extraccion-proyecto.md`. Registra (sin leer aún a fondo): commit (`git rev-parse --short HEAD`), README/CLAUDE/AGENTS/GEMINI, `pyproject`/`requirements`, `deploy.yml`, `.env.example`/`infra/variables.*.example`, `agents/<pkg>/**`, `tools/`, `integrations/`, `tests/`, evals, `docs/**`. Guarda la lista: va a `meta.fuente.detalle`.

### Fase 2 · Leer los diagramas (si existen)

Carga `reference/04-diagramas.md`. Lee `docs/diagramas/README.md` e `index.html`, y de cada HTML los títulos y textos de nodos/aristas. Obtén: lista de pasos, ramas de error, integraciones y leyenda. Será tu mapa para recorrer el código y tu control de que no falta nada.

### Fase 3 · Extraer del código, sección por sección

Con la tabla de `02-extraccion-proyecto.md`, en este orden (cada uno alimenta al siguiente):

1. `pipeline` (orden real de `sub_agents`/Workflow, tipo de agente, modelo, herramientas, lee/escribe, fallo).
2. `servicios` y sus `endpoints` (método, ruta, qué envía, qué lee de la respuesta, ramas de error).
3. `decisiones` (enums/constantes de resultado y sus grupos).
4. `estado` (contrato de claves), `entrada`, `salida`.
5. `interruptores`/`calculadoras` (kill-switches, lotes, timeouts), `variables`, `despliegue`, `pruebas`.
6. `documentos` (ADR, runbook, etapas), `pendientes` (TODO, TASKS, MEMORY, discrepancias).

Para repos grandes puedes delegar la lectura por sección en subagentes de exploración, pidiéndoles rutas y citas de código, no conclusiones.

### Fase 4 · Escribir `datos.js`

Carga `reference/01-esquema-datos.md` y `reference/03-redaccion.md`. Parte de `assets/ejemplo-datos.js` si el agente se parece (pipeline de reglas con recorrido y embudo) o del esqueleto mínimo del esquema. Escribe en `docs/documentacion/datos.js`:

- Obligatorio: `meta` (con `sujeto` y `fuente`), `pipeline`, `servicios`.
- Recomendado para toda entrega: `diagramas` (si hay), `decisiones`, `estado`, `variables`, `despliegue`, `pruebas`, `faq`, `glosario`, `pendientes`, `tour`.
- Según el agente: `recorrido` (2–7 escenarios: el feliz, los «no aplica» más comunes, una revisión manual, una caída técnica), `embudo` (agentes que filtran por compuertas), `entrada.playground` (si se invoca por `/run` con payload), `interruptores` (si hay modos seco/real o kill-switch), `calculadoras` (lotes/ventanas).
- Doble registro en cada texto (`simple` / `tecnica`); constantes de ejemplo ficticias al inicio, reutilizadas en todo el recorrido.

### Fase 5 · Ensamblar

```sh
python <carpeta-de-esta-skill>/scripts/ensamblar.py --datos docs/documentacion/datos.js --salida docs/documentacion-<repo>.html
```

El comando va en una sola línea para que sirva igual en bash y en PowerShell. Si `python` no existe en el sistema, usa `python3` (Linux) o `py` (Windows).

El script inyecta los datos en el motor, pone el `<title>`, escapa `</script>` y **rechaza** datos que parezcan secretos o PII reales (JWT, API keys, llaves privadas, tokens Zoho, correos `@cun.edu.co`). Si falla, corrige `datos.js`; nunca lo esquives.

### Fase 6 · Verificar

Carga `reference/05-checklist-calidad.md` y recórrelo completo. Mínimo indispensable:

- Abre el HTML en el navegador (servido por HTTP si la herramienta no abre `file://`) y confirma que **no** aparece «Datos inconsistentes» y que `window.__DOC_ADK_VALIDACION` es `[]`.
- Consola sin errores; revisa vistas Simple y Técnica, mapa, recorrido, diagramas (enlaces relativos), tema oscuro y ancho móvil.

### Fase 7 · Informe al dev

En el chat: archivos generados, secciones incluidas/omitidas, lista de `ilustrativo` y `pendientes` a validar con el equipo, discrepancias código/README/diagramas, y el comando de regeneración. Si no había diagramas, sugiere crearlos con `diagram-design`.

## Modo actualización

1. Lee el `datos.js` existente y su `meta.fuente.commit`.
2. `git diff --stat <commit-anterior>..HEAD` y `git log --oneline <commit-anterior>..HEAD` para acotar qué cambió.
3. Actualiza **solo** las secciones afectadas; conserva textos, escenarios y glosario que sigan siendo ciertos.
4. Actualiza `meta.fuente`, `meta.estado` y `pendientes` (quita lo ya comprobado, agrega lo nuevo).
5. Reensambla y repite la Fase 6.

Si el commit anterior ya no existe (rebase/squash), haz una revisión completa por secciones.

## Calidad que se espera

- Una persona de soporte entiende **qué hace, qué no puede hacer y qué pasa cuando falla** solo con la vista Simple y el tour.
- Un dev que hereda el agente puede **invocarlo, configurarlo, desplegarlo y diagnosticar un fallo** solo con la vista Técnica, sin abrir el código.
- Nada en la página es falso: lo dudoso está marcado.

## Referencia local

| Archivo | Cuándo cargarlo |
|---|---|
| [reference/01-esquema-datos.md](./reference/01-esquema-datos.md) | Fase 4: esquema completo de `window.AGENTE`, referencias cruzadas y esqueleto mínimo. |
| [reference/02-extraccion-proyecto.md](./reference/02-extraccion-proyecto.md) | Fases 1 y 3: variantes de estructura de los repos ADK CUN y tabla dato → fuente. |
| [reference/03-redaccion.md](./reference/03-redaccion.md) | Fase 4: tono, doble registro, analogía, datos ficticios, glosario, FAQ y tour. |
| [reference/04-diagramas.md](./reference/04-diagramas.md) | Fase 2: cómo leer `docs/diagramas` y enlazarlos en la sección «Diagramas». |
| [reference/05-checklist-calidad.md](./reference/05-checklist-calidad.md) | Fase 6: verificación completa e informe final. |
| [assets/motor.html](./assets/motor.html) | No se edita en proyectos. Plantilla con el marcador `/*__DATOS_AGENTE__*/`. |
| [assets/ejemplo-datos.js](./assets/ejemplo-datos.js) | Ejemplo completo y real (agente «Descuentos anticipados», datos de personas ficticios). |
| [scripts/ensamblar.py](./scripts/ensamblar.py) | Fase 5: `--datos`, `--salida`, `--motor`, `--titulo`. Solo biblioteca estándar. |

## Relación con otras skills

- `google-adk-cun`: contexto CUN de agentes ADK (plantilla base, buenas prácticas, `reference/politica-despliegue.md`) para describir correctamente arquitectura y despliegue.
- `google-agents-cli-*`: si el proyecto usa `agents-cli`, sus comandos (`agents-cli run`, `eval run`, `deploy`) son los que van en `despliegue.comandos` y `pruebas.comandos`.
- `diagram-design`: crear o actualizar diagramas en `docs/diagramas/` (fuera del alcance de esta skill).
- `qa-and-testing`: la sección `pruebas` describe lo que exista; no genera pruebas.
