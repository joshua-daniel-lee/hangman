CREATE TABLE IF NOT EXISTS players (
  id SERIAL PRIMARY KEY,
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
  ADD COLUMN IF NOT EXISTS avatar TEXT NOT NULL DEFAULT 'panda';

-- Migrate any legacy avatar constraint & values cleanly to the 9 Winter Zoo Animal Avatars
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

CREATE UNIQUE INDEX IF NOT EXISTS players_name_lower_idx ON players (LOWER(name));

CREATE TABLE IF NOT EXISTS words (
  id SERIAL PRIMARY KEY,
  word TEXT NOT NULL UNIQUE CHECK (word ~ '^[A-Z]{5,10}$'),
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

CREATE TABLE IF NOT EXISTS matches (
  id SERIAL PRIMARY KEY,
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

CREATE TABLE IF NOT EXISTS rounds (
  id SERIAL PRIMARY KEY,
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
