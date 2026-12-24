# Plan

R1 y R5: el agente compara y copia directamente desde `harness/opencode` a las rutas elegidas, conservando ajustes locales. Node 24 solo para pruebas de desarrollo. Validar ambas plataformas en CI.

R2 y R3: API de servidor de OpenCode V2.6.7. `execute.before`, `execute.after` y `context` comparten estado efímero acotado por sesión y ubicación. El agente consulta y verifica la memoria; la transferencia usa el encargo, sin acceso directo al almacenamiento. Probar aislamiento, repetición, restablecimiento y entradas adversas.

R4: `coder.md` portable, independiente de proveedor. Comprobar precedencia con la configuración del usuario antes de adoptarlo. Validación según la política del proyecto.

R6: `harness/AGENTS.md` autocontenido para un único agente. Los recordatorios automáticos se sustituyen por instrucciones explícitas. Probar estructura y revisar manualmente el flujo sin herramientas opcionales.
