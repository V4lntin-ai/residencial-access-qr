#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
API_DIR="$SCRIPT_DIR/../apps/api"

cd "$API_DIR"

if [ ! -d ".venv" ]; then
  echo "ERROR: .venv no encontrado en $API_DIR"
  echo "Crea el entorno primero: python3 -m venv .venv && .venv/bin/pip install -r requirements.txt"
  exit 1
fi

if [ ! -f ".env" ]; then
  echo "ERROR: .env no encontrado. Copia .env.example y edita los valores."
  exit 1
fi

exec .venv/bin/uvicorn app.main:app \
  --host 0.0.0.0 \
  --port 8000 \
  --reload
