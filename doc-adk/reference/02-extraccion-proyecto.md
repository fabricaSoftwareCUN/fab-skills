# 02 · De dónde sale cada dato en un proyecto ADK CUN

Regla de oro: **cada afirmación de `datos.js` sale de un archivo que leíste**. Si no lo pudiste comprobar en el código, no lo escribas como hecho: márcalo `ilustrativo` o llévalo a `pendientes`.

## 0. Prohibido leer o copiar

- `.env`, `.env.local`, `*.pem`, `credentials*.json`, `service-account*.json`, `token*.json`, `secrets/`. Varios repos (`adk-starter-template`, `agent-adk-cun360`, `agent-apoyo-economico`, …) tienen `.env` con valores reales.
- Valores de variables: solo **nombres**. Los valores por defecto únicamente si están en código o en un `*.example`.
- Datos reales de personas que aparezcan en tests, fixtures, logs o `docs/analisis_ticket_*.md`: cámbialos por ficticios (ver `03-redaccion.md`).

## 1. Inventario inicial (fase 1)

Lista, sin abrir todavía el detalle:

```bash
git rev-parse --short HEAD; git log -1 --format=%cs        # meta.fuente
ls; ls docs docs/diagramas 2>/dev/null
find . -name "agent.py" -not -path "*/.venv/*"              # dónde está el root_agent
find . -path ./.venv -prune -o -name "*.py" -print | grep -E "subagents|tools|integrations|flows|pipeline|core|services" | head -80
```

## 2. Estructuras que vas a encontrar

| Variante | Ejemplos | Dónde está la raíz |
|---|---|---|
| Estándar | arl, categorizador, verificacion-academica, saldos-a-favor | `agents/<pkg>/agent.py` → `root_agent = build_root_agent()` en `subagents/` |
| Starter template | adk-starter-template, ceditos, deuda-ctayuda, encuentra-tu-practica | `agents/<pkg>/` con `core/` (incl. `callbacks.py`), `flows/`, `pipeline/`, `schemas/`, `services/`, `orchestrator.py`; ADR `docs/adr/0001-arquitectura-por-flujos.md` |
| Raíz plana | pago-no-registrado, apoyo-economico | `agent.py` en la raíz + `subagents/`, `tools/`, `integrations/` |
| Paquete propio (agents-cli) | emision-recibos-matricula | `recibos_matricula_agent/`, `deployment/`, `agents-cli-manifest.yaml`, `tests/eval/` |
| Workflow API ADK 2.x | verificacion-academica | Nodos y aristas del `Workflow`: cada nodo es un paso (`tipo: "workflow"`) |
| Varios agentes | saldos-a-favor (`saldos_a_favor` + `consulta_saldos`) | **Un `datos.js` y un HTML por agente** |
| A2A | descuento-convenios, saldos-a-favor | `RemoteA2aAgent` / `to_a2a`: el agente remoto es un paso `tipo: "remoto"` o un servicio |

## 3. Tabla dato → fuente

| Sección | Fuente principal | Cómo extraerlo |
|---|---|---|
| `meta.nombre`, `frase` | `README.md` (título y primer párrafo), `CLAUDE.md`/`AGENTS.md`/`GEMINI.md` | Reescribe con tus palabras; verifica contra el código. |
| `meta.stack` | `pyproject.toml`, `requirements.txt` (`google-adk==`), `Dockerfile` (`FROM python:`) | Versiones exactas. Añade Cloud Run, Firestore, Gemini si se usan. |
| `meta.servicios` | `.github/workflows/deploy.yml` (≈ `SERVICE_NAME`, `--service`, `gcloud run deploy`) | Nombres por ambiente (`adk-<nombre>-dev/prod`; hay excepciones). |
| `meta.dispara` | README («Pub/Sub», «webhook»), `main.py`/FastAPI, `infra/*pubsub*.sh` | Quién llama y con qué payload. |
| `meta.estado` | `deploy.yml`, CHANGELOG, `TASKS.md`, `MEMORY.md`, flags en código | Desplegado/no, kill-switches, con/sin LLM. |
| `meta.garantias` | Idempotencia (Firestore lock), dry-run, guardas de PII, fail-closed | Solo lo que el código hace de verdad. |
| `pipeline` | `build_root_agent()`, `SequentialAgent(sub_agents=[…])`, `ParallelAgent`, `LoopAgent`, `Workflow`, clases `BaseAgent._run_async_impl` | El orden de `sub_agents` es el orden del pipeline. Por paso: archivo, qué lee de `ctx.session.state[...]`, qué escribe (`state_delta`, `output_key`), servicios que llama, rama de error. |
| `pipeline[].tipo/modelo/herramientas/instruccion` | `LlmAgent(model=…, tools=[…], instruction=…, output_schema=…, output_key=…)`, archivos `prompts/`, `instructions.py` | Modelo exacto; resume la instrucción en 1–3 frases (no la copies entera). |
| `servicios` | `tools/*.py`, `integrations/*`, `services/*`, clientes `httpx`/`requests`/`aiohttp`, MCP (`MCPToolset`, `ZOHO_MCP_URL`), Firestore (`google.cloud.firestore`) | Un servicio por sistema externo (Zoho Desk, App360, App-Financial360, Gemini, Firestore, APIs CUN…). |
| `endpoints[]` | La función cliente: método, ruta, payload armado, campos de la respuesta que se leen | `envia.ejemplo` con la forma exacta que arma el código; `espera.campos` = solo lo que el código lee. |
| `endpoints[].fallos` | `try/except`, `raise_for_status`, ramas por `status_code`, reintentos (`tenacity`, bucles), timeouts | Una fila por rama. Tests de la tool (`tests/test_<tool>.py`) confirman casos. |
| `decisiones` | Enums/constantes (`class Resultado(str, Enum)`, `ESTADOS = {...}`), dicts de categorías, `schemas/` | Agrupa por momento (clasificar, validar, ejecutar, responder). |
| `estado` | `subagents/estado.py`, constantes `STATE_*`, `docs/contrato-estado.md` | Tabla clave → quién escribe → quién lee. Marca `temp:` como `temporal`. |
| `entrada` | Receptor/primer paso, modelos Pydantic de entrada, `parse_*`, README «Llamar al agente por API» | Campos, validación, límites; `construir()` replica esa validación. |
| `salida` | Último paso, claves de resumen en el estado, respuesta HTTP (ACK 200 / 5xx para reintento) | Ejemplos con datos ficticios; marca `ilustrativo` si no viste una corrida real. |
| `interruptores` | Variables booleanas (`MODO_EJECUCION`, `*_ENABLED`, `*_APLICAR`, `DRY_RUN`, «interruptor de escrituras») | Reglas = combinaciones reales que el código evalúa. |
| `calculadoras` | Límites de lotes, concurrencia, timeouts (`--timeout` de Cloud Run), paginación | Solo si ayuda a operar. |
| `variables` | `.env.example`, `infra/variables.{develop,main}.example`, líneas `EV_<VAR>: ${{ vars.X }}`/`${{ secrets.X }}` de `deploy.yml`, `config/settings.py` (`os.getenv`) | `secrets.*` → `t: "secreto"`; usuario/clave → `credencial`. Cruza las tres fuentes y reporta diferencias en `pendientes`. |
| `despliegue` | `deploy.yml` (ramas, jobs, aprobación manual), `Dockerfile`, `infra/*.sh/.ps1`, `docs/politica-despliegue.md` | Ambientes `develop`→dev, `main`→prod (y qa si existe). Política CUN: ver skill `google-adk-cun` → `reference/politica-despliegue.md`. |
| `pruebas` | `tests/`, `pytest.ini`, `tests/eval/`, `*.evalset.json`, `tools/eval_*.py`, `docs/eval_*.json`, `docs/baseline_*.md` | Suites, qué cubren, comandos (`pytest -q`, `agents-cli eval run`). |
| `diagramas` | `docs/diagramas/**` | Ver `04-diagramas.md`. |
| `documentos` | `docs/adr/*.md`, `docs/runbook.md`, `docs/etapas/*.md`, `docs/*.md`, `CHANGELOG.md` | Enlaces relativos a `docs/` con una línea de para qué sirve cada uno. |
| `glosario` | Términos del dominio que aparecen en el código y README | 12–25 términos; los técnicos (ADK, state, `temp:`, Pub/Sub, idempotencia) y los del negocio. |
| `faq` | Dudas obvias de alguien que recibe el proyecto: ¿usa IA?, ¿puede hacer daño?, ¿qué pasa si se cae X?, ¿cómo lo pruebo sin riesgo? | Respuestas respaldadas por el código. |
| `pendientes` | `TODO`/`FIXME` (`grep -rn "TODO\|FIXME"`), `TASKS.md`, `MEMORY.md`, diferencias entre fuentes, ejemplos `ilustrativo` | Honestidad: lo que no se pudo verificar. |

## 4. Callbacks, guardas y transversales

Busca `before_agent_callback`, `after_model_callback`, `before_tool_callback` (`core/callbacks.py`), guardas de PII, rate limiting, alertas (`infra/*alert*`). Van en `pipeline[].tecnica` del paso al que afectan, en `meta.garantias` o en `decisiones.reglas`.

## 5. Ciclo típico CUN (para orientarte, no para copiar)

Ticket de Zoho Desk → Pub/Sub push → candado de idempotencia en Firestore → `SequentialAgent`: receptor → clasificador (LLM) → validadores (APIs CUN / App360) → ejecutor → redactor/respondedor (LLM) → cierre en Zoho → ACK 200 (o 5xx para que Pub/Sub reintente). Confirma cada eslabón en el código del proyecto: muchos agentes se desvían de este patrón.
