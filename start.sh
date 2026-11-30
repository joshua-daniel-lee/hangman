#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

echo "==> Checking Docker Desktop..."
if ! docker info >/dev/null 2>&1; then
  echo "Error: Docker Desktop does not appear to be running. Please start Docker Desktop and re-run ./start.sh." >&2
  exit 1
fi

if [[ ! -f .env && -f .env.example ]]; then
  cp .env.example .env
  echo "==> Created .env from .env.example"
fi

if [[ -f .env ]]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi

if [[ -z "${NEXT_PUBLIC_SUPABASE_URL:-}" && -z "${DEV_AUTH_BYPASS:-}" ]]; then
  export DEV_AUTH_BYPASS=true
fi

if [[ ! -d node_modules ]]; then
  echo "==> Installing npm dependencies..."
  npm install
fi

PGWEB_PORT="${PGWEB_PORT:-8081}"
echo "==> Starting PostgreSQL and pgweb containers..."
if ! PGWEB_PORT="$PGWEB_PORT" docker compose up -d; then
  if [[ "$PGWEB_PORT" == "8081" ]]; then
    echo "==> Port 8081 is already in use on this machine; falling back to PGWEB_PORT=8082..."
    PGWEB_PORT=8082
    export PGWEB_PORT
    export NEXT_PUBLIC_PGWEB_URL="http://localhost:8082"
    docker compose up -d
  else
    exit 1
  fi
fi

echo "==> Waiting for PostgreSQL to become healthy..."
until docker compose exec -T postgres pg_isready -U "${POSTGRES_USER:-postgres}" -d "${POSTGRES_DB:-hangman}" >/dev/null 2>&1; do
  sleep 1
done

echo "==> Applying idempotent database schema & starter Word Bank..."
npm run db:init

APP_PORT="${PORT:-8080}"

echo ""
echo "============================================================"
echo "  Hangman Game:         http://localhost:${APP_PORT}"
echo "  Database GUI (pgweb): http://localhost:${PGWEB_PORT}"
echo "  Press Ctrl+C to stop the Next.js server (run ./stop.sh to"
echo "  also stop Docker containers while keeping all saved data)."
echo "============================================================"
echo ""

APP_PID=""
cleanup() {
  if [[ -n "$APP_PID" ]] && kill -0 "$APP_PID" 2>/dev/null; then
    echo ""
    echo "==> Stopping Next.js dev server..."
    kill "$APP_PID" 2>/dev/null || true
    wait "$APP_PID" 2>/dev/null || true
  fi
}
trap cleanup INT TERM EXIT

npx next dev -p "$APP_PORT" &
APP_PID=$!
wait "$APP_PID"
