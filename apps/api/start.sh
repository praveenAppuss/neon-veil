#!/usr/bin/env sh
set -eu

if [ "${RUN_MIGRATIONS_ON_START:-false}" = "true" ]; then
  echo "Running Alembic database migrations..."
  alembic upgrade head
fi

# Single Uvicorn worker preserves in-memory WebSocket MultiplayerHub state on free-tier nodes.
exec uvicorn app.main:app \
  --host "${API_HOST:-0.0.0.0}" \
  --port "${PORT:-${API_PORT:-8000}}" \
  --workers 1 \
  --proxy-headers \
  --forwarded-allow-ips="*"
