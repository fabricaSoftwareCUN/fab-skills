#!/usr/bin/env python3
"""Ensambla la documentación interactiva de un agente ADK (skill doc-adk).

Toma el motor (assets/motor.html de la skill) y el archivo de datos del agente
(docs/documentacion/datos.js del proyecto) y escribe UN solo HTML autocontenido
que funciona con doble clic y sin internet.

Uso:
    python ensamblar.py --datos docs/documentacion/datos.js \
                        --salida docs/documentacion-<repo>.html

Opciones:
    --motor RUTA   Motor alternativo (por defecto: ../assets/motor.html junto a este script).
    --titulo TXT   Texto del <title> (por defecto: "Documentación · <meta.nombre>").

Solo usa la biblioteca estándar. No ejecuta el JavaScript: las comprobaciones de
consistencia las hace el propio motor al abrir el HTML (aviso «Datos inconsistentes»
y la variable window.__DOC_ADK_VALIDACION).
"""
from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

MARCADOR = "/*__DATOS_AGENTE__*/"
SKILL_DIR = Path(__file__).resolve().parent.parent
MOTOR_POR_DEFECTO = SKILL_DIR / "assets" / "motor.html"

# Patrones que NUNCA deben aparecer en datos.js (secretos o PII reales probables).
SOSPECHOSOS = [
    (re.compile(r"eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}"), "parece un JWT real"),
    (re.compile(r"AIza[0-9A-Za-z_-]{30,}"), "parece una API key de Google"),
    (re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----"), "contiene una llave privada"),
    (re.compile(r"1000\.[0-9a-f]{32}\.[0-9a-f]{32}"), "parece un token de Zoho"),
    (re.compile(r"[A-Za-z0-9._%+-]+@cun\.edu\.co", re.I), "contiene un correo @cun.edu.co (usa example.com)"),
]


def error(msg: str) -> None:
    print(f"[ensamblar] ERROR: {msg}", file=sys.stderr)
    sys.exit(1)


def leer(ruta: Path) -> str:
    if not ruta.is_file():
        error(f"no existe el archivo {ruta}")
    texto = ruta.read_text(encoding="utf-8-sig")
    return texto.replace("\r\n", "\n").replace("\r", "\n")


def nombre_agente(datos: str) -> str | None:
    m = re.search(r"meta\s*:\s*\{[^}]*?nombre\s*:\s*\"([^\"]+)\"", datos, re.S)
    return m.group(1) if m else None


def main() -> None:
    ap = argparse.ArgumentParser(description="Ensambla motor.html + datos.js en un HTML autocontenido.")
    ap.add_argument("--datos", required=True, type=Path, help="Ruta a datos.js del agente")
    ap.add_argument("--salida", required=True, type=Path, help="HTML de salida (p.ej. docs/documentacion-<repo>.html)")
    ap.add_argument("--motor", type=Path, default=MOTOR_POR_DEFECTO, help="Motor HTML (por defecto, el de la skill)")
    ap.add_argument("--titulo", default=None, help="Título de la pestaña")
    a = ap.parse_args()

    motor = leer(a.motor)
    datos = leer(a.datos)

    if motor.count(MARCADOR) != 1:
        error(f"el motor debe contener exactamente un marcador {MARCADOR}")
    if not re.search(r"window\.AGENTE\s*=", datos):
        error("datos.js no asigna window.AGENTE = {...}")
    for clave in ("meta", "pipeline", "servicios"):
        if not re.search(rf"\b{clave}\s*:", datos):
            error(f"datos.js no define la clave obligatoria «{clave}»")
    if re.search(r"</script", datos, re.I):
        # Evita cerrar el <script> antes de tiempo dentro del HTML.
        datos = re.sub(r"</script", r"<\\/script", datos, flags=re.I)

    avisos = [motivo for patron, motivo in SOSPECHOSOS if patron.search(datos)]
    if avisos:
        error("datos.js parece contener datos sensibles: " + "; ".join(avisos) +
              ". Reemplázalos por valores ficticios antes de ensamblar.")

    html = motor.replace(MARCADOR, datos.rstrip("\n"))
    nombre = a.titulo or (f"Documentación · {nombre_agente(datos)}" if nombre_agente(datos) else None)
    if nombre:
        html = html.replace("<title>Documentación del agente</title>", f"<title>{nombre}</title>", 1)

    a.salida.parent.mkdir(parents=True, exist_ok=True)
    a.salida.write_text(html, encoding="utf-8", newline="\n")
    kb = len(html.encode("utf-8")) / 1024
    print(f"[ensamblar] OK: {a.salida} ({kb:.0f} KB). Ábrelo en el navegador y revisa que no aparezca «Datos inconsistentes».")


if __name__ == "__main__":
    main()
