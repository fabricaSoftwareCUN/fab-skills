# AGENTS.md

## Alcance del repositorio
- Este repo distribuye un catálogo de skills para `npx skills`, un protocolo portátil y una extensión opcional para OpenCode.
- Para replicar el comportamiento en otro repositorio sigue `factory/README.md`. La plantilla mínima es `factory/AGENTS.md`. El entorno completo de OpenCode (agentes, permisos, servidores MCP y comunicación con personas) se documenta en `factory/opencode/ENTORNO.md`: se describe para que un agente lo reconstruya, no se distribuye como configuración. Conserva las instrucciones del destino y solicita autorización antes de cambiar una instalación global.
- Mantén el protocolo portátil autocontenido: sin dependencias, rutas personales, necesidad de MCP o delegación. No versiones datos de memoria, credenciales ni configuraciones de usuario. Los componentes de OpenCode viven en `factory/opencode/`.
- Cada skill vive en una carpeta de primer nivel con `SKILL.md` y, opcionalmente, `reference/`.
- Skills distribuidas: `backend-nest-hexagonal-cun`, `doc-adk`, `front-angular-fab`, `google-adk-cun`, `memoria`, `proyectos-tareas-cun`, `qa-and-testing`, `secret-discovery`, `spec-driven-dev`, `ux-design`.
- `_template/` es plantilla local y no contenido final.
- `specs/` contiene especificaciones de cambios y no es un skill.

## Flujo correcto para agregar o editar skills
- Para crear un skill nuevo, parte de la plantilla: `cp -r _template/ <nombre-skill>/` en bash o `Copy-Item -Recurse _template <nombre-skill>` en PowerShell.
- El frontmatter de `<nombre-skill>/SKILL.md` debe incluir `name`, `description` y `license`.
- El valor `name` en frontmatter debe coincidir exactamente con el nombre de la carpeta del skill.
- Si agregas referencias locales, colocalas dentro de `reference/` del skill (singular, no plural).

## Verificacion antes de cerrar cambios
`factory/catalog.test.mjs` comprueba esta lista salvo `metadata`, que se revisa a mano.
- `name` en frontmatter coincide con el nombre de la carpeta del skill.
- `description` no supera 1024 caracteres y no esta vacia.
- `license: MIT` presente en el frontmatter.
- Valores de `metadata` son cadenas escalares (no listas ni objetos anidados).
- `SKILL.md` no supera 500 lineas.
- Finales de linea LF: `.gitattributes` fuerza `eol=lf` en todos los archivos de texto.

## Convenciones practicas del repo
- Mantener `README.md` alineado con skills disponibles y comandos de instalacion reales.
- Registrar cambios funcionales en `CHANGELOG.md` por version.
- Carpeta de referencias siempre en singular: `reference/`, nunca `references/`.
- Frontmatter minimo: `name`, `description`, `license: MIT`.
- Fecha de alineacion normativa: 2026-11-25. Las skills llevan copia integra de la normativa Outline con fecha de alineacion; si Outline cambia, actualizar las copias en las skills y en `AGENTS_EJEMPLO.md`.
- El flujo `.github/workflows/factory.yml` valida `factory/` con Node 24.18.0 en Windows, Linux y macOS. Desde la raíz ejecuta `node --test "factory/**/*.test.mjs"`, que incluye la validación del catálogo de skills y de `README.md`.
- El catálogo sirve a toda la Fábrica en Windows y Linux: todo comando de shell documentado da la forma de bash y la de PowerShell, o es una sola línea válida en ambos. Las pruebas y scripts usan solo Node o Python estándar, sin rutas ni separadores de un sistema.
