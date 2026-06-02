#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

cleanup() {
  echo ""
  echo "Deteniendo servidores..."
  kill "$API_PID" "$WEB_PID" 2>/dev/null || true
  wait "$API_PID" "$WEB_PID" 2>/dev/null || true
  echo "Listo."
}
trap cleanup INT TERM

echo "Iniciando API..."
"$SCRIPT_DIR/start-api.sh" &
API_PID=$!

echo "Iniciando Web..."
"$SCRIPT_DIR/start-web.sh" &
WEB_PID=$!

echo ""
echo "API → http://localhost:8000"
echo "Web → http://localhost:5173"
echo "Presiona Ctrl+C para detener ambos."
echo ""

wait "$API_PID" "$WEB_PID"
