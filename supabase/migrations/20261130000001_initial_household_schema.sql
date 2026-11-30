-- ============================================================================
-- 20261130000001_initial_household_schema.sql
-- Household-isolated schema + Row Level Security for Supabase & local Docker
-- ============================================================================

-- Provide minimal `auth.users` and `auth.uid()` stubs ONLY on standalone local Docker PostgreSQL
-- (Supabase already provides the `auth` schema, `auth.users`, and `auth.uid()` natively).
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'auth') THEN
    EXECUTE 'CREATE SCHEMA auth';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'auth' AND c.relname = 'users'
  ) THEN
    EXECUTE $tbl$
      CREATE TABLE auth.users (
        id UUID PRIMARY KEY,
        email TEXT,
        is_anonymous BOOLEAN NOT NULL DEFAULT false,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    $tbl$;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'auth' AND p.proname = 'uid'
  ) THEN
    EXECUTE $fn$
      CREATE FUNCTION auth.uid() RETURNS uuid AS $body$
        SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid;
      $body$ LANGUAGE sql STABLE;
    $fn$;
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 1. players (scoped per Household `user_id`)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS players (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL DEFAULT COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000001'::uuid),
  name TEXT NOT NULL CHECK (
    BTRIM(name) = name
    AND CHAR_LENGTH(name) BETWEEN 1 AND 20
    AND name ~ '^[A-Za-z0-9 ]+$'
  ),
  avatar TEXT NOT NULL DEFAULT 'panda' CHECK (
    avatar IN ('panda', 'penguin', 'tiger', 'otter', 'capybara', 'sloth', 'giraffe', 'elephant', 'owl')
  ),
  score INTEGER NOT NULL DEFAULT 0 CHECK (score >= 0),
  wins INTEGER NOT NULL DEFAULT 0 CHECK (wins >= 0),
  rounds_played INTEGER NOT NULL DEFAULT 0 CHECK (rounds_played >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE players
  ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL DEFAULT COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000001'::uuid);

ALTER TABLE players
  ADD COLUMN IF NOT EXISTS avatar TEXT NOT NULL DEFAULT 'panda';

DO $$
DECLARE
  rec RECORD;
BEGIN
  FOR rec IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'players'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) LIKE '%avatar%'
  LOOP
    EXECUTE format('ALTER TABLE players DROP CONSTRAINT %I', rec.conname);
  END LOOP;

  UPDATE players
  SET avatar = 'panda'
  WHERE avatar NOT IN (
    'panda', 'penguin', 'tiger', 'otter', 'capybara', 'sloth', 'giraffe', 'elephant', 'owl'
  );

  ALTER TABLE players
    ADD CONSTRAINT players_avatar_check
    CHECK (
      avatar IN (
        'panda', 'penguin', 'tiger', 'otter', 'capybara', 'sloth', 'giraffe', 'elephant', 'owl'
      )
    );
END $$;

CREATE OR REPLACE FUNCTION normalize_player_name_fn()
RETURNS TRIGGER AS $$
BEGIN
  NEW.name := INITCAP(BTRIM(REGEXP_REPLACE(NEW.name, '\s+', ' ', 'g')));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS players_normalize_name_trg ON players;
CREATE TRIGGER players_normalize_name_trg
  BEFORE INSERT OR UPDATE ON players
  FOR EACH ROW
  EXECUTE FUNCTION normalize_player_name_fn();

UPDATE players
SET name = INITCAP(BTRIM(REGEXP_REPLACE(name, '\s+', ' ', 'g')))
WHERE name IS DISTINCT FROM INITCAP(BTRIM(REGEXP_REPLACE(name, '\s+', ' ', 'g')));

DROP INDEX IF EXISTS players_name_lower_idx;
CREATE UNIQUE INDEX IF NOT EXISTS players_user_name_lower_idx
  ON players (user_id, LOWER(name));

-- ----------------------------------------------------------------------------
-- 2. words (`user_id IS NULL` = shared starter Word; non-null = Household custom Word)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS words (
  id SERIAL PRIMARY KEY,
  user_id UUID NULL,
  word TEXT NOT NULL CHECK (word ~ '^[A-Z]{5,10}$'),
  category TEXT NOT NULL CHECK (
    BTRIM(category) = category
    AND CHAR_LENGTH(category) >= 1
  ),
  letter_count INTEGER NOT NULL CHECK (
    letter_count = CHAR_LENGTH(word)
    AND letter_count BETWEEN 5 AND 10
  ),
  added_by_player_id INTEGER REFERENCES players(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE words ADD COLUMN IF NOT EXISTS user_id UUID NULL;

-- Drop legacy global UNIQUE(word) constraint so distinct Households can add custom Words independently
DO $$
DECLARE
  rec RECORD;
BEGIN
  FOR rec IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'words'::regclass
      AND contype = 'u'
  LOOP
    EXECUTE format('ALTER TABLE words DROP CONSTRAINT %I', rec.conname);
  END LOOP;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS words_system_word_idx
  ON words (word)
  WHERE user_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS words_household_word_idx
  ON words (user_id, word)
  WHERE user_id IS NOT NULL;

-- ----------------------------------------------------------------------------
-- 3. matches & match_players (scoped per Household `user_id`)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS matches (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL DEFAULT COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000001'::uuid),
  mode TEXT NOT NULL CHECK (mode IN ('single', 'multiplayer')),
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed')),
  difficulty_plan TEXT NOT NULL DEFAULT 'escalating' CHECK (
    difficulty_plan IN ('tier_1', 'tier_2', 'tier_3', 'escalating')
  ),
  total_rotations INTEGER NOT NULL DEFAULT 3 CHECK (total_rotations >= 1),
  current_rotation INTEGER NOT NULL DEFAULT 1 CHECK (current_rotation >= 1),
  current_turn_index INTEGER NOT NULL DEFAULT 0 CHECK (current_turn_index >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ
);

ALTER TABLE matches
  ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL DEFAULT COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000001'::uuid);

ALTER TABLE matches
  ADD COLUMN IF NOT EXISTS difficulty_plan TEXT NOT NULL DEFAULT 'escalating';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'matches_difficulty_plan_check'
  ) THEN
    ALTER TABLE matches
      ADD CONSTRAINT matches_difficulty_plan_check
      CHECK (difficulty_plan IN ('tier_1', 'tier_2', 'tier_3', 'escalating'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS matches_user_status_idx ON matches (user_id, status);

CREATE TABLE IF NOT EXISTS match_players (
  id SERIAL PRIMARY KEY,
  match_id INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  turn_order INTEGER NOT NULL CHECK (turn_order BETWEEN 0 AND 5),
  match_score INTEGER NOT NULL DEFAULT 0 CHECK (match_score >= 0),
  rounds_won INTEGER NOT NULL DEFAULT 0 CHECK (rounds_won >= 0),
  UNIQUE (match_id, player_id),
  UNIQUE (match_id, turn_order)
);

-- ----------------------------------------------------------------------------
-- 4. rounds & guesses (scoped per Household `user_id`)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS rounds (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL DEFAULT COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000001'::uuid),
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  word_id INTEGER NOT NULL REFERENCES words(id) ON DELETE RESTRICT,
  match_id INTEGER REFERENCES matches(id) ON DELETE CASCADE,
  rotation_number INTEGER NOT NULL DEFAULT 1 CHECK (rotation_number >= 1),
  difficulty_tier INTEGER NOT NULL DEFAULT 1 CHECK (difficulty_tier IN (1, 2, 3)),
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (
    status IN ('in_progress', 'won', 'lost')
  ),
  wrong_guesses INTEGER NOT NULL DEFAULT 0 CHECK (wrong_guesses BETWEEN 0 AND 6),
  consecutive_misses INTEGER NOT NULL DEFAULT 0 CHECK (consecutive_misses BETWEEN 0 AND 6),
  hints_used INTEGER NOT NULL DEFAULT 0 CHECK (hints_used >= 0),
  points_earned INTEGER NOT NULL DEFAULT 0 CHECK (points_earned >= 0),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ
);

ALTER TABLE rounds
  ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL DEFAULT COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000001'::uuid);
ALTER TABLE rounds ADD COLUMN IF NOT EXISTS match_id INTEGER REFERENCES matches(id) ON DELETE CASCADE;
ALTER TABLE rounds ADD COLUMN IF NOT EXISTS rotation_number INTEGER NOT NULL DEFAULT 1;
ALTER TABLE rounds ADD COLUMN IF NOT EXISTS difficulty_tier INTEGER NOT NULL DEFAULT 1;
ALTER TABLE rounds ADD COLUMN IF NOT EXISTS consecutive_misses INTEGER NOT NULL DEFAULT 0;
ALTER TABLE rounds ADD COLUMN IF NOT EXISTS hints_used INTEGER NOT NULL DEFAULT 0;

CREATE UNIQUE INDEX IF NOT EXISTS rounds_one_active_per_player_idx
  ON rounds (player_id)
  WHERE status = 'in_progress';

CREATE TABLE IF NOT EXISTS guesses (
  id SERIAL PRIMARY KEY,
  round_id INTEGER NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
  letter TEXT NOT NULL CHECK (letter ~ '^[A-Z]$'),
  is_correct BOOLEAN NOT NULL,
  is_hint BOOLEAN NOT NULL DEFAULT false,
  guessed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (round_id, letter)
);

ALTER TABLE guesses ADD COLUMN IF NOT EXISTS is_hint BOOLEAN NOT NULL DEFAULT false;

-- ----------------------------------------------------------------------------
-- 5. Row Level Security (RLS) Policies for Defense-in-Depth on Supabase
-- ----------------------------------------------------------------------------
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE words ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE guesses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS players_household_all ON players;
CREATE POLICY players_household_all ON players
  FOR ALL
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS words_household_select ON words;
CREATE POLICY words_household_select ON words
  FOR SELECT
  USING (user_id IS NULL OR user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS words_household_write ON words;
CREATE POLICY words_household_write ON words
  FOR ALL
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS matches_household_all ON matches;
CREATE POLICY matches_household_all ON matches
  FOR ALL
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS match_players_household_all ON match_players;
CREATE POLICY match_players_household_all ON match_players
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM matches m
      WHERE m.id = match_players.match_id
        AND m.user_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM matches m
      WHERE m.id = match_players.match_id
        AND m.user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS rounds_household_all ON rounds;
CREATE POLICY rounds_household_all ON rounds
  FOR ALL
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS guesses_household_all ON guesses;
CREATE POLICY guesses_household_all ON guesses
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM rounds r
      WHERE r.id = guesses.round_id
        AND r.user_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM rounds r
      WHERE r.id = guesses.round_id
        AND r.user_id = (SELECT auth.uid())
    )
  );
