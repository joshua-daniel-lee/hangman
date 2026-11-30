-- ============================================================================
-- 20261130000002_player_badges_and_pins.sql
-- 24 Collectible Game Badges (`player_badges`) + `players.pinned_badge_id` + RLS
-- ============================================================================

ALTER TABLE players
  ADD COLUMN IF NOT EXISTS pinned_badge_id TEXT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'players_pinned_badge_check'
  ) THEN
    ALTER TABLE players
      ADD CONSTRAINT players_pinned_badge_check
      CHECK (
        pinned_badge_id IS NULL OR pinned_badge_id IN (
          'christmas-01-partridge',
          'christmas-02-turtle-doves',
          'christmas-03-french-hens',
          'christmas-04-calling-birds',
          'christmas-05-golden-rings',
          'christmas-06-geese-a-laying',
          'christmas-07-swans-a-swimming',
          'christmas-08-maids-a-milking',
          'christmas-09-ladies-dancing',
          'christmas-10-lords-a-leaping',
          'christmas-11-pipers-piping',
          'christmas-12-drummers-drumming',
          'god-zeus',
          'god-hera',
          'god-poseidon',
          'god-demeter',
          'god-athena',
          'god-apollo',
          'god-artemis',
          'god-ares',
          'god-aphrodite',
          'god-hephaestus',
          'god-hermes',
          'god-dionysus'
        )
      );
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS player_badges (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL DEFAULT COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000001'::uuid),
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  badge_id TEXT NOT NULL CHECK (
    badge_id IN (
      'christmas-01-partridge',
      'christmas-02-turtle-doves',
      'christmas-03-french-hens',
      'christmas-04-calling-birds',
      'christmas-05-golden-rings',
      'christmas-06-geese-a-laying',
      'christmas-07-swans-a-swimming',
      'christmas-08-maids-a-milking',
      'christmas-09-ladies-dancing',
      'christmas-10-lords-a-leaping',
      'christmas-11-pipers-piping',
      'christmas-12-drummers-drumming',
      'god-zeus',
      'god-hera',
      'god-poseidon',
      'god-demeter',
      'god-athena',
      'god-apollo',
      'god-artemis',
      'god-ares',
      'god-aphrodite',
      'god-hephaestus',
      'god-hermes',
      'god-dionysus'
    )
  ),
  round_id INTEGER REFERENCES rounds(id) ON DELETE SET NULL,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (player_id, badge_id)
);

CREATE INDEX IF NOT EXISTS player_badges_user_player_idx
  ON player_badges (user_id, player_id);

ALTER TABLE player_badges ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS player_badges_household_all ON player_badges;
CREATE POLICY player_badges_household_all ON player_badges
  FOR ALL
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);
