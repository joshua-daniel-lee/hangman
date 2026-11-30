# Deploying Aella & Meara Build a Snowman to Supabase + Vercel

The codebase is pre-wired for **Supabase PostgreSQL + Supabase Auth** and **Vercel**. Follow these 4 steps to go live.

---

## 1. Create Your Supabase Project & Run Migrations

1. Create a new project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. Open **SQL Editor** in Supabase and run the numbered SQL files in [`supabase/migrations/`](../supabase/migrations/) in order (or run `supabase db push` via the Supabase CLI), then run `npm run db:init` once locally with `DATABASE_URL` pointed at your Supabase URI to seed the curated 3rd–5th grade **Word Bank**:
   ```bash
   DATABASE_URL="postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres" npm run db:init
   ```
   *(All tables—`players`, `words`, `matches`, `match_players`, `rounds`, `guesses`, and `player_badges`—have PostgreSQL **Row Level Security** enabled automatically.)*

---

## 2. Enable Email & Anonymous Guest Sign-Ins in Supabase Auth

1. In Supabase Dashboard → **Authentication → Providers**:
   - Ensure **Email** is enabled (supports both Email + Password and Email Magic Links).
2. In **Authentication → Settings (User Signups)**:
   - Turn **ON** **"Allow anonymous sign-ins"** so visitors can click **⛄ Play as Guest** with one tap and later upgrade via **✨ Save Guest Progress** without losing any Players, Scores, or Badges.
3. In **Authentication → URL Configuration**:
   - Set **Site URL** to your production Vercel URL (e.g., `https://aella-meara-snowman.vercel.app`).
   - Add `https://aella-meara-snowman.vercel.app/auth/callback` (and `http://localhost:8080/auth/callback` for local testing) under **Redirect URLs**.

---

## 3. Configure Environment Variables on Vercel

Import the GitHub repository into [Vercel](https://vercel.com/new) and add these three Environment Variables:

| Variable | Where to Find It in Supabase |
|---|---|
| `DATABASE_URL` | **Connect → Transaction Pooler** (`port 6543`, URI string with your DB password) |
| `NEXT_PUBLIC_SUPABASE_URL` | **Project Settings → API → Project URL** |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | **Project Settings → API → Project API keys (`anon` `public`)** |

> **Security Note**: `DEV_AUTH_BYPASS` is hard-blocked in code whenever `NODE_ENV === "production"` or `VERCEL === "1"`, so local development flags can never bypass authentication on Vercel.

---

## 4. Deploy & Play!

Click **Deploy** on Vercel. When the deployment URL opens:
- The animated **Aella & Meara Build a ~~Hang~~Snowman!** Start Screen loads immediately.
- Clicking **Single Player**, **Multiplayer**, **🏅 Badges**, or **+ Add Word** opens the Light-Mode Household Sign-In / **Play as Guest** modal.
- Every Household owns its own isolated roster of kid Players, active Matches, Scoreboard, Trophy Case Badges, and kid-safe custom Words!
