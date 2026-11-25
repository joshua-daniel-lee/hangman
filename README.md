# Hangman Studio — Phaser 3 + PostgreSQL + Pseudocode

An educational Hangman game designed with a fourth grader to play 5-to-10-letter vocabulary **Rounds** while peeking inside both the **Pseudocode** and the live **PostgreSQL** relational database powering every click.

## Quick Start (Docker Desktop + Node.js)

```bash
# Spin up PostgreSQL, pgweb, schema/seed, and the Next.js + Phaser app:
./start.sh
```

- **Hangman Game**: `http://localhost:8080`
- **Database GUI (`pgweb`)**: `http://localhost:8081` (auto-falls back to `:8082` if `:8081` is already in use on your Mac)

### Stopping & Resetting

```bash
# Stop Next.js and Docker containers WITHOUT deleting saved Players, Scores, or custom Words:
./stop.sh

# Wipe the database volume back to factory starter Words (prompts for confirmation):
./reset-db.sh
```

## Learning Surfaces

- **Pseudocode Companion Docs**: Read the standalone fourth-grade recipes in [`docs/pseudocode/`](./docs/pseudocode/) or toggle the live side-by-side **Pseudocode** drawer in the app, which auto-highlights whichever recipe just ran!
- **Database X-Ray + `pgweb`**: Watch every `SELECT`, `INSERT`, and `UPDATE` in real time in the **Database X-Ray** drawer (secret **Words** stay masked while a **Round** is `in_progress`), or click **Open Database GUI (`pgweb`)** to inspect `players`, `words`, `rounds`, and `guesses` directly.
- **Future Custom Character Seam**: Stick-figure rendering is isolated behind `CharacterDisplay` (`src/game/character/CharacterDisplay.ts` & `StickFigureDisplay.ts`) so a custom sprite sheet can be swapped in later without touching Round or database code.

## Deploying Later to Vercel + Supabase

1. Create a Supabase project and run [`src/server/db/schema.sql`](./src/server/db/schema.sql) followed by [`src/server/db/seed.sql`](./src/server/db/seed.sql) in the Supabase SQL Editor.
2. Deploy this Next.js repo to Vercel with `DATABASE_URL` set to your Supabase PostgreSQL URI, leaving `NEXT_PUBLIC_PGWEB_URL` unset (use Supabase Studio's Table Editor as your cloud database GUI).
