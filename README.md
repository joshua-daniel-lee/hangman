# Zookeeper Hangman — Phaser 3 + PostgreSQL (3rd–5th Grade Edition)

A bright **Light Mode** Lagoon Teal & Strawberry Pink Hangman game built with **Phaser 3**, **Next.js 15**, and **PostgreSQL**—featuring **Single Player** & **Pass-and-Play Multiplayer**, 8 **Animal Avatars**, a friendly 6-part **Zookeeper**, **3-misses-in-a-row Auto-Hints**, prominent **Category** banners, and procedural Web Audio music & sound effects.

## Quick Start (Docker Desktop + Node.js)

```bash
./start.sh
```

- **Play the Game**: `http://localhost:8080`
- **Behind-the-Scenes Database GUI (`pgweb`)**: `http://localhost:8081` (auto-falls back to `:8082` if `:8081` is already bound on your Mac)

### Stopping & Resetting

```bash
./stop.sh      # Stops cleanly WITHOUT deleting saved Players, Avatars, Scores, or Words
./reset-db.sh  # Confirmation-guarded wipe & re-seed back to the 96 starter 3rd–5th grade Words
```

## Customizing Art with Gemini + Pseudocode Companion Docs

- **Drop-In Gemini Art Guide**: See [`docs/GEMINI-ART-GUIDE.md`](./docs/GEMINI-ART-GUIDE.md) for copy-paste Gemini prompts and instructions to drop custom PNGs into `public/assets/zookeeper/` and `public/assets/avatars/` (automatically detected at startup!).
- **Kid-Friendly Pseudocode Companions**: Read [`docs/pseudocode/`](./docs/pseudocode/) alongside the code to see plain-English explanations of the game and database rules.

## Deploying Later to Vercel + Supabase

1. Run [`src/server/db/schema.sql`](./src/server/db/schema.sql) and [`src/server/db/seed.sql`](./src/server/db/seed.sql) in the Supabase SQL Editor.
2. Deploy to Vercel with `DATABASE_URL` set to your Supabase PostgreSQL URI.
