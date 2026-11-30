# Aella & Meara Build a Snowman (Phaser 3 + Supabase + Next.js)

A bright **Light Mode** Lagoon Teal & Strawberry Pink word-building game built with **Phaser 3**, **Next.js 15**, **Supabase Auth**, and **PostgreSQL**—optimized for **MacBook Air** widescreen viewports (`1280 × 720` 16:9 HD stage) and featuring:
- **Aella & Meara Build a ~~Hang~~Snowman!** native handwritten visual pun lockup
- **Single Player** & **Pass-and-Play Multiplayer** (`2–6` Players per Household)
- **24 Collectible Game Badges** (*12 Days of Christmas* + *12 Greek Gods*) with a 2-tab **Trophy Case** & **Pinned Showcase Badge**
- **9 Winter Zoo Animal Avatars** (`Panda`, `Penguin`, `Tiger`, `Otter`, `Capybara`, `Sloth`, `Giraffe`, `Elephant`, `Owl`)
- **8 Starter Word Categories** (`Animals`, `Space`, `Nature`, `Food`, `School`, `Ocean`, `Winter`, `Mythology` — 128 curated 3rd–5th grade Words) + kid-safe private Household `+ Add Word`
- **Supabase Household Auth** (Email/Password, Magic Link, & 1-Click Anonymous **Play as Guest** with in-place **Save Guest Progress** upgrade) + PostgreSQL **Row Level Security**

## Quick Start Locally (Docker Desktop + Node.js)

```bash
./start.sh
```

- **Play the Game**: `http://localhost:8080`
- **Behind-the-Scenes Database GUI (`pgweb`)**: `http://localhost:8081`

### Stopping, Resetting, & Cleaning Art

```bash
./stop.sh          # Stops cleanly WITHOUT deleting saved Players, Scores, Badges, or Words
./reset-db.sh      # Confirmation-guarded wipe & re-seed back to the 128 starter Words
npm run art:clean  # Slices & converts stage, avatar, and 4x3 badge sheets to transparent WebPs
```

## Verification & Tests

```bash
npm run typecheck  # TypeScript strict check
npm run build      # Next.js production build
npm test           # Vitest + PostgreSQL integration suite (uses hangman_test DB)
```

## Deploying to Supabase + Vercel

See [`docs/SUPABASE-VERCEL-SETUP.md`](./docs/SUPABASE-VERCEL-SETUP.md) for the step-by-step guide to running [`supabase/migrations/`](./supabase/migrations/), enabling Email + Anonymous Guest Sign-Ins in Supabase Auth, and setting `DATABASE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, and `NEXT_PUBLIC_SUPABASE_ANON_KEY` on Vercel.
