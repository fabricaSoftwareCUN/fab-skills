# 03 · Cómo redactar los textos de `datos.js`

La página la leen dos públicos a la vez: **negocio/soporte** (vista Simple) y **devs/DevOps que heredan el agente** (vista Técnica). Cada texto tiene que servirle a su público sin obligar al otro a leerlo.

## Idioma y tono

- Español neutro de Colombia, tuteo («mira», «pruébalo»). Frases cortas, voz activa, verbos concretos.
- Sin relleno ni marketing: «revisa 100 tickets por corrida», no «potente solución inteligente».
- Números con formato `es-CO` en textos (11.640), fechas ISO (`2026-11-30`), zona horaria explícita si importa (UTC-5).
- Comillas latinas «…» para nombres de estados, modos y conceptos; `code` (en `tecnica`) para claves, variables, rutas y códigos.

## Doble registro

| Campo | Público | Cómo |
|---|---|---|
| `simple` | Negocio | Qué pasa y por qué importa. Sin siglas, sin nombres de clases. Usa la analogía del oficio. |
| `tecnica` / `tecnico` / `t` | Devs | Exacto y verificable: nombres de clases, claves de estado, rutas, status HTTP, variables, límites. |

Ejemplo:
- simple: «Busca al estudiante por su cédula en la libreta de contactos de la universidad (el CRM).»
- tecnica: «GET `/Contacts/search?criteria=(N_mero_de_identificaci_n1:equals:<cédula>)`. Un 204 es `sin_contacto_crm`; un 5xx es `error_tecnico` de la etapa `crm`.»

## Analogía (`meta.analogia`)

Un oficio humano reconocible que haga lo mismo: «auxiliar de cartera muy cuidadoso», «recepcionista que clasifica la correspondencia», «auditor que revisa expedientes». Cuenta el recorrido completo en 4–6 frases, incluyendo qué hace ante la duda.

## Honestidad: `ilustrativo` y `pendientes`

- Ejemplo de request/response armado leyendo el código (no capturado de una corrida real) → `espera.ilustrativo: true` o `salida.claves[].ilustrativo: true`.
- Porcentajes del embudo → siempre `embudo.ilustrativo` con un texto que diga que son inventados.
- Lo que no se pudo comprobar, discrepancias entre fuentes (README dice X, código hace Y — **manda el código**), riesgos abiertos → `pendientes.items` con tono `warn`/`err`/`info`.
- Nunca inventes un endpoint, un campo o un código de resultado para «completar» una sección. Una sección vacía se omite.

## Datos de ejemplo: siempre ficticios

| Dato | Usa |
|---|---|
| Cédula | `1012345678`, `1098765432` |
| Nombre | `ESTUDIANTE EJEMPLO`, `PERSONA PRUEBA` |
| Correo | `estudiante.ejemplo@example.com` (nunca `@cun.edu.co` real ni personal) |
| Teléfono | `3001234567` |
| Ticket / IDs | `7001234`, `TK-2026-004321`, ids Zoho con ceros `5059000000123456` |
| Empresas | `INDUSTRIAS EJEMPLO S.A.S.` |
| Tokens | `eyJhbGciOi…` truncado, `<token>`, `<usuario-tecnico>` |

Declara las constantes de ejemplo al inicio de `datos.js` (`const CED = "1012345678";`) y reúsalas para que todo el recorrido sea coherente. `ensamblar.py` rechaza JWT completos, API keys de Google, llaves privadas, tokens Zoho y correos `@cun.edu.co`.

## Secciones que más ayudan a otro equipo

1. **Garantías** (3–5): qué NO puede pasar y por qué (dry-run por defecto, idempotencia, fail-closed, sin PII en la salida).
2. **Fallos por endpoint**: la tabla «Si pasa esto… / El agente…» es lo que más consulta quien opera el agente.
3. **Decisiones**: cada código de resultado con su significado y su grupo (aplicable / no aplica / revisión manual / error técnico / omitido).
4. **FAQ** (8–12): ¿usa IA?, ¿puede hacer algo irreversible?, ¿qué pasa si lo corro dos veces?, ¿y si se cae un sistema?, ¿quién lo dispara?, ¿cómo lo pruebo sin riesgo?, ¿qué datos personales guarda?
5. **Pendientes**: lo que falta comprobar, con fecha.

## Glosario

12–25 términos. Cada `d` en 1–2 frases sencillas. Agrega `alias` para plurales o variantes («candado» / «candados»). Usa `noAuto: true` en palabras demasiado comunes que no conviene subrayar en todo el texto («Período», «Convenio»).

## Tour

6–11 pasos, cada uno con `ir` (id de sección), `titulo` corto y `texto` que diga qué tocar («Pulsa «Ver cómo cae»…»). El primero con `vista: "simple"`.

## Íconos y colores

Un emoji por paso/servicio, coherente en toda la página. Colores de servicio distintos y con buen contraste en claro y oscuro (`#4c6ef5`, `#e8590c`, `#2b8a3e`, `#ae3ec9`, `#1098ad`, `#c2255c`, `#5f3dc4`).
