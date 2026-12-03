#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "[ERROR] No se detecto Node.js instalado. Descargalo desde https://nodejs.org"
  exit 1
fi

if [ ! -f "dist/server.cjs" ]; then
  echo "[ERROR] No se encontro dist/server.cjs. Ejecuta npm run build primero."
  exit 1
fi

export NODE_ENV=production
export PORT="${PORT:-3000}"

echo "========================================================"
echo "  SEGUROSFLY TV - SERVIDOR AUTONOMO ACTIVO"
echo "  URL Local: http://localhost:${PORT}"
echo "  Logs en archivo: logs/segurosfly-tv.log"
echo "========================================================"

if command -v xdg-open >/dev/null 2>&1; then
  (sleep 1 && xdg-open "http://localhost:${PORT}") >/dev/null 2>&1 &
elif command -v open >/dev/null 2>&1; then
  (sleep 1 && open "http://localhost:${PORT}") >/dev/null 2>&1 &
fi

exec node dist/server.cjs
