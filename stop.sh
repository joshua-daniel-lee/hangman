#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

APP_PORT="${PORT:-8080}"

echo "==> Stopping any local Next.js server on port ${APP_PORT}..."
EXISTING_PIDS="$(lsof -tiTCP:"${APP_PORT}" -sTCP:LISTEN 2>/dev/null || true)"
if [[ -n "$EXISTING_PIDS" ]]; then
  kill $EXISTING_PIDS 2>/dev/null || true
fi

echo "==> Stopping Docker containers (preserving saved Players, Scores, and Words)..."
docker compose down

echo "==> Stopped cleanly. Your database volume (hangman_pgdata) is safe for next time!"
