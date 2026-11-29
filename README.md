# Snowman Hangman — Winter Zoo Edition (Phaser 3 + PostgreSQL)

A bright **Light Mode** Lagoon Teal & Strawberry Pink Winter Zoo Hangman game built with **Phaser 3**, **Next.js 15**, and **PostgreSQL**—optimized for **MacBook Air** widescreen viewports (`1280 × 720` 16:9 HD stage) and featuring **Single Player** & **Pass-and-Play Multiplayer**, selectable **Low / Medium / Hard** Rounds, 9 custom **Winter Zoo Animal Avatars** (`Panda`, `Penguin`, `Tiger`, `Otter`, `Capybara`, `Sloth`, `Giraffe`, `Elephant`, `Owl`), a 6-part **Snowman** built by correct Guesses, **3-wrong-guesses Auto-Hints**, prominent **Category** banners, and procedural Web Audio music & sound effects.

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

## Verification & Tests

```bash
npm run typecheck  # TypeScript strict check
npm run build      # Next.js production build
npm test           # Vitest + PostgreSQL integration suite (uses hangman_test DB)
```

## Winter Zoo Artwork & Pseudocode Companion Docs

- **Custom Artwork (`public/art/`)**: See [`docs/GEMINI-ART-GUIDE.md`](./docs/GEMINI-ART-GUIDE.md) for how `ArtProcessor.ts` automatically removes white JPEG backgrounds via corner flood-fill and slices `public/art/Snowman.jpeg` into 6 seamless ground-up parts alongside `Background.jpeg` and the 9 Animal Avatar portraits.
- **Kid-Friendly Pseudocode Companions**: Read [`docs/pseudocode/`](./docs/pseudocode/) alongside the code to see plain-English explanations of the game and database rules.

## Deploying Later to Vercel + Supabase

1. Run [`src/server/db/schema.sql`](./src/server/db/schema.sql) and [`src/server/db/seed.sql`](./src/server/db/seed.sql) in the Supabase SQL Editor.
2. Deploy to Vercel with `DATABASE_URL` set to your Supabase PostgreSQL URI.
