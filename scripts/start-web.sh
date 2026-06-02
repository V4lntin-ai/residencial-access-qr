#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WEB_DIR="$SCRIPT_DIR/../apps/web"

cd "$WEB_DIR"

if [ ! -d "node_modules" ]; then
  echo "node_modules no encontrado. Instalando dependencias..."
  npm install
fi

exec npm run dev
