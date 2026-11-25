CREATE TABLE IF NOT EXISTS players (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL CHECK (
    BTRIM(name) = name
    AND CHAR_LENGTH(name) BETWEEN 1 AND 20
    AND name ~ '^[A-Za-z0-9 ]+$'
  ),
  score INTEGER NOT NULL DEFAULT 0 CHECK (score >= 0),
  wins INTEGER NOT NULL DEFAULT 0 CHECK (wins >= 0),
  rounds_played INTEGER NOT NULL DEFAULT 0 CHECK (rounds_played >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'words_category_check'
  ) THEN
    ALTER TABLE words DROP CONSTRAINT words_category_check;
    ALTER TABLE words ADD CONSTRAINT words_category_check
      CHECK (BTRIM(category) = category AND CHAR_LENGTH(category) >= 1);
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS rounds (
  id SERIAL PRIMARY KEY,
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  word_id INTEGER NOT NULL REFERENCES words(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (
    status IN ('in_progress', 'won', 'lost')
  ),
  wrong_guesses INTEGER NOT NULL DEFAULT 0 CHECK (wrong_guesses BETWEEN 0 AND 6),
  points_earned INTEGER NOT NULL DEFAULT 0 CHECK (points_earned >= 0),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS rounds_one_active_per_player_idx
  ON rounds (player_id)
  WHERE status = 'in_progress';

CREATE TABLE IF NOT EXISTS guesses (
  id SERIAL PRIMARY KEY,
  round_id INTEGER NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
  letter TEXT NOT NULL CHECK (letter ~ '^[A-Z]$'),
  is_correct BOOLEAN NOT NULL,
  guessed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (round_id, letter)
);
