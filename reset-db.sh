#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

echo "WARNING: This will permanently erase all saved Players, Scores, Rounds, and custom Words in your local Docker database."
read -r -p "Type 'reset' to wipe and re-seed the database: " CONFIRM

if [[ "$CONFIRM" != "reset" ]]; then
  echo "Cancelled. Database was NOT modified."
  exit 0
fi

echo "==> Removing Docker containers and database volume..."
docker compose down -v

echo "==> Starting fresh PostgreSQL and pgweb..."
docker compose up -d

until docker compose exec -T postgres pg_isready -U "${POSTGRES_USER:-postgres}" -d "${POSTGRES_DB:-hangman}" >/dev/null 2>&1; do
  sleep 1
done

echo "==> Re-applying schema and starter Word Bank..."
npm run db:init

echo "==> Database reset complete!"
