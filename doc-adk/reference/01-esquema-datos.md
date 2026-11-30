# 01 · Esquema de `datos.js` (`window.AGENTE`)

`datos.js` es un archivo JavaScript (no JSON) que asigna **un único objeto** a `window.AGENTE`. El motor (`assets/motor.html`) pinta cada sección solo si su clave existe. Lo mínimo para que la página funcione: `meta`, `pipeline` y `servicios`.

```js
(function () {
  "use strict";
  /* constantes y pasos reutilizables (opcional), con datos de personas FICTICIOS */
  window.AGENTE = { meta: {...}, pipeline: [...], servicios: [...], /* opcionales */ };
})();
```

Ejemplo completo y real: `assets/ejemplo-datos.js` (agente «Descuentos anticipados»). Cópialo como punto de partida cuando el agente se parezca; si no, arranca del esqueleto mínimo del final.

## Convenciones comunes

| Convención | Valores / regla |
|---|---|
| Doble registro | Casi todo bloque tiene `simple` (sin jerga, para negocio) y `tecnica`/`tecnico` (exacto, para devs). Vista «Simple» muestra el primero; «Técnica», el segundo. Si solo hay uno, se usa en ambas. |
| `tono` | `ok` · `warn` · `err` · `info` · `neutral` (verde, ámbar, rojo, azul, gris). |
| `id` | `snake_case` o una palabra, único dentro de su lista. Se usa en referencias cruzadas. |
| `icono` | Un emoji. Opcional casi siempre. |
| `ilustrativo` | `true` (o un texto) cuando el ejemplo NO se comprobó contra el sistema real. El motor lo avisa en pantalla. |
| Funciones | Solo se permiten en `entrada.playground.construir`, `calculadoras[].calcula` y `calculadoras[].visual`. Todo lo demás son datos. |
| Referencias | `pipeline[].servicios` → `servicios[].id`; `servicios[].usadoPor` → `pipeline[].id`; `recorrido...ep` = `"<servicio>.<endpoint>"`; `decisiones` filas → `grupos[].id`; `embudo.salidas[].codigo` → código de `decisiones`; `diagramas.items[].pasos`, `estado.claves[].escribe/leen`, `salida.claves[].paso` → `pipeline[].id`; `tour[].ir` → id de sección. Una referencia rota aparece en el aviso **«Datos inconsistentes»**. |

IDs de sección (para `tour[].ir`): `inicio`, `mapa`, `diagramas`, `embudo`, `recorrido`, `entrada`, `servicios`, `decisiones`, `estado`, `salida`, `operacion`, `config`, `despliegue`, `pruebas`, `faq`, `glosario`, `documentos`, `pendiente`.

---

## `meta` (obligatorio) → sección «Resumen» y pie

| Campo | Tipo | Oblig. | Qué es |
|---|---|---|---|
| `nombre` | texto | sí | Nombre humano del agente («Descuentos anticipados»). También va al `<title>`. |
| `repo` | texto | sí | Nombre del repositorio. |
| `sujeto` | `{uno, varios, art}` | recomendado | De quién trata cada caso: `{uno:"ticket", varios:"tickets", art:"un"}`. Personaliza textos del embudo, recorrido y menú. Por defecto «caso». |
| `frase` / `fraseTecnica` | texto | sí | Qué hace, en una oración (simple / técnica). |
| `stack` | texto[] | sí | `["Google ADK 2.11.0","Python 3.12","Cloud Run","Firestore","Gemini 2.5 Flash"]`. Versiones reales del `pyproject.toml`/`requirements.txt`. |
| `dispara` | `{nombre, detalle, entrada}` | sí | Quién lo invoca (Zoho Desk vía Pub/Sub, App Experience, un script…). |
| `servicios` | `{dev, prod, …}` | no | Nombres de los servicios Cloud Run por ambiente. |
| `fuente` | `{commit, fecha, detalle}` | sí | Commit corto (`git rev-parse --short HEAD`), fecha ISO y archivos leídos. Sin esto la doc no es trazable. |
| `estado` | `[{texto, tono}]` | sí | Chips del estado actual (desplegado, kill-switch, con/sin LLM…). |
| `garantias` | `[{icono, titulo, texto}]` | recomendado | 3–5 garantías de seguridad que el código cumple de verdad. |
| `analogia` | `{titulo, texto}` | recomendado | El agente explicado como un oficio humano. |
| `empieza` | `[{icono,titulo,texto,vista,ir|tour}]` | no | Reemplaza los caminos «¿Por dónde empiezo?» por defecto. |

## `pipeline` (obligatorio) → «Mapa del flujo», viñetas, matriz

Lista **en orden de ejecución** de subagentes/pasos.

| Campo | Tipo | Oblig. | Qué es |
|---|---|---|---|
| `id` | texto | sí | Id único (`receptor`, `clasificador`…). |
| `nombre`, `icono`, `corto` | texto | sí | Nombre visible, emoji y frase de la viñeta. |
| `simple` / `tecnica` | texto | sí | Qué hace, en los dos registros. |
| `servicios` | id[] | sí (`[]` si ninguno) | Sistemas externos que llama. |
| `lee` / `escribe` | texto[] | sí | Claves del estado de sesión que lee y escribe (`temp:` incluidas). |
| `fallo` | texto | sí | Qué pasa si algo falla en este paso. |
| `tipo` | `codigo`·`llm`·`workflow`·`paralelo`·`bucle`·`remoto` | recomendado | Clase de agente ADK (BaseAgent de reglas, LlmAgent, Workflow, ParallelAgent, LoopAgent, RemoteA2aAgent). Se pinta como chip. |
| `modelo` | texto | si `llm` | Modelo exacto del código (`gemini-2.5-flash`). |
| `herramientas` | texto[] | no | Tools que tiene el LlmAgent (nombres de función). |
| `instruccion` | texto | no | Resumen (no copia) del prompt: objetivo, restricciones y formato de salida. |
| `salidaEsquema` | texto | no | `output_schema`/`output_key` (p.ej. `ClasificacionTicket → state.clasificacion`). |
| `archivo` | texto | recomendado | Ruta del código (`agents/adk_arl/subagents/receptor.py`). |
| `efectos` | texto | no | Efectos fuera del agente (escribe en Zoho, crea un registro…). Se ve en «Contrato de estado». |

## `servicios` (obligatorio, puede ser `[]`) → «Servicios que consume»

| Campo | Tipo | Qué es |
|---|---|---|
| `id`, `nombre`, `icono` | texto | Identidad. |
| `color` | hex | Color de las líneas del mapa (distinto por servicio: `#4c6ef5`, `#e8590c`, `#2b8a3e`, `#ae3ec9`, `#1098ad`, `#c2255c`). |
| `tipo` | texto | «API REST v1», «MCP», «Firestore», «Gemini»… |
| `simple` | texto | Qué es ese sistema para alguien de negocio. |
| `base` / `auth` | texto | Variable de la URL base y mecanismo de autenticación (nombres de variables, nunca valores). |
| `usadoPor` | id[] | Pasos que lo usan. Si se omite, el motor lo deduce de `pipeline`. |
| `endpoints[]` | ver abajo | Cada llamada distinta. |

`endpoints[]`: `id`, `metodo` (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `Firestore`, `MCP`, `LLM`), `ruta`, `para`, `simple`, y:

- `envia`: `{ejemplo, simple: [frases], campos: [{campo, para}], formato?: "form"|"query", nota?}`
- `espera`: `{ejemplo, simple, campos: [{campo, para}] /* los que el código LEE: se resaltan */, ilustrativo?, normalizada?: {titulo, ejemplo}, nota?}`
- `fallos`: `[{caso, hace, tono}]` — una fila por cada rama de error del código (4xx, 5xx, timeout, vacío, 204…).

## `diagramas` (opcional) → «Diagramas»

```js
diagramas: {
  carpeta: "diagramas/",
  simple: "…", tecnica: "…",
  leyenda: ["Rectángulo = paso del agente", "Línea punteada = error controlado"],  // de docs/diagramas/README.md
  items: [
    { archivo: "diagramas/00-vista-general.html", titulo: "Vista general", icono: "🗺️",
      simple: "…", tecnica: "…", pasos: ["receptor", "clasificador"],
      preview: "diagramas/_preview/00-vista-general.png" /* opcional */ },
  ],
}
```
Rutas **relativas al HTML generado** (que vive en `docs/`). Ver `04-diagramas.md`.

## `estado` (opcional, recomendado) → «Contrato de estado»

```js
estado: {
  simple: "…", tecnica: "…", fuente: "agents/x/subagents/estado.py",
  claves: [{ clave: "clasificacion", escribe: "clasificador", leen: ["validador","redactor"],
             simple: "…", tecnico: "Dict con categoria, confianza…", temporal: false }],
}
```
La tabla «por paso» se arma sola con `pipeline[].lee/escribe/efectos`.

## `embudo` (opcional) → «El embudo»

Para agentes que filtran casos por compuertas sucesivas. `titulo`, `lead`, `simple`, `tecnica`, `ilustrativo` (texto: los % son inventados), `nota`, `total`, `fallo` (% de fallos técnicos), `final: {icono, nombre, grupo}`, `errorGrupo?`, `compuertas: [{id, icono, pregunta, pasa (0–100), servicios[], llamada (bool), simple, tecnica, salidas: [{codigo, peso?}]}]`. Requiere `decisiones`.

## `recorrido` (opcional) → «Un <sujeto> paso a paso»

`titulo`, `menu?` (texto del índice), `simple`, `etapas: [{id, nombre, soloReal?}]`, `modo?: {etiqueta, simple}` (interruptor «aplicar de verdad»), `escenarios: [{id, nombre, grupo, resumen, pasos[], cierre?, secoFin?}]`.

Cada paso: `{etapa, tipo: "llamada"|"local", titulo, explica, real?, ep?: "servicio.endpoint", url?, req?, status?, res?, formato?, sinCuerpo?, dato?, datoTitulo?, decision: {tipo: "sigue"|"para"|"fin", texto, codigo?, grupo?, consecuencia?}, final?}`. Patrón recomendado: definir pasos reutilizables en una constante `P` y componer escenarios cambiando solo lo distinto (ver el ejemplo).

## `entrada` (opcional) → «Qué le envías»

`titulo?`, `lead?`, `leadTecnica?`, `simple`, `tecnica`, `campos: [{nombre, tipo, obligatorio, defecto, ejemplo, simple, regla}]`, `limites: [texto]`, `vias: [{id, nombre, simple}]`, `playground?: {titulo, simple, ejemplos: [{nombre, valores}], campos: [{id, label, tipo: "texto"|"check", valor, ayuda}], construir(v) → {ok, errores:[{campo,msg}], avisos:[], entiende, json, jsonTitulo, comandos:[{id,nombre,codigo}], nota}}`.

`construir` debe replicar la validación real del receptor y generar comandos `curl` y PowerShell contra `adk api_server` (`/apps/<app>/users/<u>/sessions` + `/run`).

## `decisiones` (opcional) → «Qué decide»

`simple`, `reglas: [{icono, titulo, texto}]`, `grupos: [{id, nombre, icono, tono, simple}]`, `catalogos: [{id, titulo, intro, filas: [{codigo, grupo, simple, tecnico}]}]`. Un catálogo por momento (al clasificar, al ejecutar, al responder…). Los códigos salen de enums/constantes del código.

## `salida` (opcional) → «Qué devuelve»

`lead?`, `simple`, `tecnica`, `mensajeFinal?`, `claves: [{clave, paso, simple, ejemplo, campos?: [{campo, para}], nota?, ilustrativo?}]`, `noSale: [texto]`, `continuar: [texto]`, `continuarTitulo?`.

## `interruptores` y `calculadoras` (opcional) → «Operación»

- `interruptores: {titulo, lead?, simple, switches: [{id, variable, label, simple, defecto}], presets: [{nombre, valores}], reglas: [{cuando: {id: bool}, resultados: [{titulo, texto, tono}], nota}]}` — la **primera** regla cuyo `cuando` coincide gana: ordénalas de la más específica a la más general.
- `calculadoras: [{id, titulo, simple, inputs: [{id, label, min, max, paso, valor, nota}], calcula(v) → [{label, valor, nota, tono?}], visual?(v) → {total, unidad, marca, ultima, texto(k)}}]`.

## `variables` (opcional) → «Configuración»

`simple`, `tecnica`, `grupos: [texto]`, `lista: [{n, g, t: "variable"|"credencial"|"secreto", ob, d, c}]` (nombre, grupo, tipo, obligatoria, valor por defecto, comentario). El botón «Copiar plantilla .env» genera placeholders: **nunca** pongas valores reales en `d`.

## `despliegue` (opcional) → «Despliegue»

```js
despliegue: {
  simple: "…", tecnica: "…",
  ambientes: [{ nombre: "Dev", rama: "develop", servicio: "adk-arl-dev", plataforma: "Cloud Run us-central1",
                acceso: "Privado (ID token)", estado: "Desplegado", tono: "ok", nota: "…" }],
  ci: { archivo: ".github/workflows/deploy.yml", pasos: ["Tests", "Build imagen", "Deploy Cloud Run"] },
  comandos: [{ titulo: "Correr en local", codigo: "adk api_server agents --port 8001" }],
  notas: ["Producción se despliega con aprobación manual (política PROC-DEP)."],
}
```

## `pruebas` (opcional) → «Pruebas»

`simple`, `tecnica`, `suites: [{nombre, tipo: "unit"|"integracion"|"eval"|"e2e"|"manual", ruta, cubre}]`, `comandos: [{titulo, codigo}]`, `nota`.

## `faq`, `glosario`, `documentos`, `pendientes`, `tour` (opcionales)

- `faq: [{icono, p, r, t?}]` — pregunta, respuesta simple, respuesta técnica.
- `glosario: [{t, d, alias?: [texto], noAuto?: true}]` — cada término (y alias) se subraya automáticamente en el texto con su definición. `noAuto` evita subrayar palabras muy comunes.
- `documentos: {simple, items: [{titulo, ruta, tipo, simple, icono?}]}` — rutas relativas a `docs/` (`adr/0001-…md`, `runbook.md`, `../README.md`).
- `pendientes: {simple, fecha, items: [{tono, t, d}]}` — lo no comprobado, honesto.
- `tour: [{ir, vista?, titulo, texto}]` — recorrido guiado de 6–11 pasos. Si se omite, se arma solo con las secciones visibles.

---

## Esqueleto mínimo válido

```js
(function () {
  "use strict";
  window.AGENTE = {
    meta: {
      nombre: "Gestión ARL", repo: "agent-gestion-arl",
      sujeto: { uno: "ticket", varios: "tickets", art: "un" },
      frase: "…", fraseTecnica: "…",
      stack: ["Google ADK 2.11.0", "Python 3.12", "Cloud Run"],
      dispara: { nombre: "Zoho Desk", detalle: "Webhook → Pub/Sub push", entrada: "{\"ticket_id\": \"…\"}" },
      fuente: { commit: "abc1234", fecha: "2026-11-30", detalle: "README.md y agents/adk_arl/**/*.py" },
      estado: [{ texto: "Dev desplegado", tono: "ok" }],
    },
    pipeline: [
      { id: "receptor", nombre: "Receptor", icono: "📥", corto: "…", simple: "…", tecnica: "…",
        tipo: "codigo", servicios: ["zoho"], lee: [], escribe: ["ticket"], fallo: "…" },
    ],
    servicios: [
      { id: "zoho", nombre: "Zoho Desk", icono: "🎫", color: "#e8590c", tipo: "MCP", simple: "…",
        base: "ZOHO_MCP_URL", auth: "…", endpoints: [] },
    ],
  };
})();
```
