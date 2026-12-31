#!/usr/bin/env python3
"""Servidor Python per a Aula Connectada (PROJECTE_FES2026).

Aquest servidor és l'únic component que llegeix `dades_simulades.csv`,
processa les lectures amb Python i exposa els resultats en JSON a
`/api/lectures` perquè JavaScript (`app.js`) actuï com a enllaç amb la web.
"""

from __future__ import annotations 

import csv
import json
import os
import re
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from aula import Aula
from controladors import purificador_co2 as controlar_purificador, termostat as controlar_termostat

BASE_DIR = Path(__file__).resolve().parent
CSV_PATH = BASE_DIR / "dades_simulades.csv"
CO2_LIMIT = 900
REQUIRED_COLUMNS = ("hora", "nom", "temperatura", "co2", "purificador_co2", "moviment")
TIME_PATTERN = re.compile(r"^([01]\d|2[0-3]):([0-5]\d)$")

# Fitxers estàtics permesos per a la interfície web (el CSV i els .py no s'exposen al navegador)
ALLOWED_STATIC_FILES = {
    "/": ("index.html", "text/html; charset=utf-8"),
    "/index.html": ("index.html", "text/html; charset=utf-8"),
    "/app.js": ("app.js", "application/javascript; charset=utf-8"),
    "/dashboard.css": ("dashboard.css", "text/css; charset=utf-8"),
}


def parse_number(value: str, column: str, line_number: int) -> float:
    raw = (value or "").strip()
    if raw == "":
        raise ValueError(f'Valor buit a "{column}" (línia {line_number}).')
    try:
        return float(raw)
    except ValueError as exc:
        raise ValueError(f'Valor no vàlid de "{column}" a la línia {line_number}: {raw!r}') from exc


def processar_lectura_python(row: dict[str, str], line_number: int) -> dict:
    """Processa una fila del CSV i calcula els estats amb controladors.py."""
    hora = (row.get("hora") or "").strip()
    nom = (row.get("nom") or "").strip()
    if not TIME_PATTERN.match(hora):
        raise ValueError(f'L\'hora "{hora}" no té el format HH:MM (línia {line_number}).')
    if not nom:
        raise ValueError(f"Falta el nom de l'aula a la línia {line_number}.")

    temperatura = parse_number(row["temperatura"], "temperatura", line_number)
    co2 = int(round(parse_number(row["co2"], "co2", line_number)))
    purificador_co2 = int(round(parse_number(row["purificador_co2"], "purificador_co2", line_number)))
    moviment = int(round(parse_number(row["moviment"], "moviment", line_number)))

    if co2 < 0 or purificador_co2 not in (0, 1) or moviment not in (0, 1):
        raise ValueError(f"Lectura fora de rang a la línia {line_number}.")

    aula = Aula(nom, temperatura, co2, 0, moviment, purificador_co2, 0)
    purificador_co2 = controlar_purificador(aula)
    termostat = controlar_termostat(aula)

    return {
        "hora": hora,
        "nom": nom,
        "temperatura": round(temperatura, 2),
        "co2": co2,
        "purificador_co2": purificador_co2,
        "moviment": moviment,
        # Estats calculats directament per Python
        "alerta_co2": co2 > CO2_LIMIT,
        "llums": bool(moviment),
        "termostat": termostat,
    }


def llegir_dades_csv(csv_path: Path = CSV_PATH) -> list[dict]:
    if not csv_path.exists():
        raise FileNotFoundError(
            f"No s'ha trobat {csv_path.name} a la mateixa carpeta que server.py."
        )

    with csv_path.open("r", encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        if not reader.fieldnames:
            raise ValueError("El fitxer CSV està buit.")

        clean_headers = [h.strip() for h in reader.fieldnames if h is not None]
        missing = [col for col in REQUIRED_COLUMNS if col not in clean_headers]
        if missing:
            raise ValueError(f"Falten columnes al CSV: {', '.join(missing)}.")

        records: list[dict] = []
        for line_number, raw_row in enumerate(reader, start=2):
            if not raw_row or all((v or "").strip() == "" for v in raw_row.values()):
                continue
            row = {k.strip(): (v or "").strip() for k, v in raw_row.items() if k is not None}
            records.append(processar_lectura_python(row, line_number))

    if not records:
        raise ValueError("El CSV no conté mesures.")
    return records


class AulaHandler(BaseHTTPRequestHandler):
    def _send_json(self, payload: dict, status: int = HTTPStatus.OK) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:
        path = self.path.split("?", 1)[0]

        if path == "/api/lectures":
            try:
                records = llegir_dades_csv()
                self._send_json(
                    {
                        "backend": "Python",
                        "co2_limit": CO2_LIMIT,
                        "source": CSV_PATH.name,
                        "count": len(records),
                        "records": records,
                    }
                )
            except Exception as exc:
                self._send_json({"error": str(exc)}, status=HTTPStatus.INTERNAL_SERVER_ERROR)
            return

        if path in ALLOWED_STATIC_FILES:
            filename, content_type = ALLOWED_STATIC_FILES[path]
            file_path = BASE_DIR / filename
            if not file_path.exists():
                self.send_error(HTTPStatus.NOT_FOUND, f"No s'ha trobat {filename}")
                return
            data = file_path.read_bytes()
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", content_type)
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return

        # Qualsevol altre fitxer (com dades_simulades.csv o .py) queda bloquejat al navegador
        self.send_error(HTTPStatus.FORBIDDEN, "Accés no permès des del navegador.")

    def log_message(self, format: str, *args) -> None:
        print(f"[Python Server] {self.address_string()} - {format % args}")


def main() -> None:
    host = os.environ.get("HOST", "0.0.0.0")
    port = int(os.environ.get("PORT", "8000"))
    server = ThreadingHTTPServer((host, port), AulaHandler)
    print(f"Servidor Python actiu a http://localhost:{port}")
    print(f"API JSON per a JavaScript: http://localhost:{port}/api/lectures")
    print("Prem Ctrl+C per aturar-lo.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServidor aturat.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
