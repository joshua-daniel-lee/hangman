import type { PoolClient } from "pg";
import type { BadgeMeta } from "@/shared/badges";
import {
  getDifficultyTierMeta,
  rotationToDifficultyTier,
} from "@/shared/tiers";
import { ValidationError } from "@/shared/validation";
import type {
  DifficultyTier,
  GuessRecord,
  Player,
  RoundStatus,
  RoundView,
} from "@/types/domain";
import { DEFAULT_DEV_HOUSEHOLD_ID } from "./auth";
import { evaluateRoundWinBadgesInTransaction } from "./badges";
import { getPool } from "./db/pool";
import { getPlayerById, listScoreboard } from "./players";

export const MAX_WRONG_GUESSES = 6;

const SELECT_ROUND_WITH_WORD_BASE = `
  SELECT r.id, r.player_id, r.word_id, r.match_id, r.rotation_number,
         r.difficulty_tier, r.status, r.wrong_guesses,
         r.consecutive_misses, r.hints_used,
         r.points_earned, r.started_at, r.finished_at,
         w.word, w.category, w.letter_count
  FROM rounds r
  JOIN words w ON w.id = r.word_id
`;

export interface RoundWithWordRow {
  id: number;
  player_id: number;
  word_id: number;
  match_id: number | null;
  rotation_number: number;
  difficulty_tier: number;
  status: RoundStatus;
  wrong_guesses: number;
  consecutive_misses: number;
  hints_used: number;
  points_earned: number;
  started_at: Date | string;
  finished_at: Date | string | null;
  word: string;
  category: string;
  letter_count: number;
}

export interface GuessRow {
  letter: string;
  is_correct: boolean;
  is_hint: boolean;
  guessed_at: Date | string;
}

function toIso(value: Date | string | null): string | null {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

export function getTierBonus(tier: DifficultyTier): number {
  return getDifficultyTierMeta(tier).bonusPoints;
}

export function getTierWordLengthRange(tier: DifficultyTier): {
  minLen: number;
  maxLen: number;
} {
  const { minLen, maxLen } = getDifficultyTierMeta(tier);
  return { minLen, maxLen };
}

export function calculateWinPoints(
  wordLength: number,
  wrongGuesses: number,
  difficultyTier: DifficultyTier = 1
): number {
  const remainingSpareGuesses = Math.max(0, MAX_WRONG_GUESSES - wrongGuesses);
  return (
    wordLength * 10 +
    remainingSpareGuesses * 5 +
    getTierBonus(difficultyTier)
  );
}

export function buildRoundView(
  row: RoundWithWordRow,
  guessRows: GuessRow[]
): RoundView {
  const guessedLetters: GuessRecord[] = guessRows.map((g) => ({
    letter: g.letter,
    isCorrect: g.is_correct,
    isHint: Boolean(g.is_hint),
    guessedAt: toIso(g.guessed_at) ?? new Date().toISOString(),
  }));

  const revealedSet = new Set(
    guessedLetters.filter((g) => g.isCorrect).map((g) => g.letter)
  );

  const maskedLetters = [...row.word].map((ch) =>
    revealedSet.has(ch) ? ch : null
  );

  const isComplete = row.status === "won" || row.status === "lost";

  return {
    id: row.id,
    playerId: row.player_id,
    matchId: row.match_id ?? null,
    rotationNumber: Number(row.rotation_number ?? 1),
    difficultyTier: rotationToDifficultyTier(Number(row.difficulty_tier ?? 1)),
    status: row.status,
    category: row.category,
    letterCount: Number(row.letter_count),
    maskedLetters,
    guessedLetters,
    wrongGuesses: Number(row.wrong_guesses),
    maxWrongGuesses: MAX_WRONG_GUESSES,
    consecutiveMisses: Number(row.consecutive_misses ?? 0),
    hintsUsed: Number(row.hints_used ?? 0),
    pointsEarned: Number(row.points_earned),
    revealedWord: isComplete ? row.word : null,
    startedAt: toIso(row.started_at) ?? new Date().toISOString(),
    finishedAt: toIso(row.finished_at),
  };
}

export async function fetchGuesses(
  queryable: { query: PoolClient["query"] },
  roundId: number
): Promise<GuessRow[]> {
  const res = await queryable.query<GuessRow>(
    `SELECT letter, is_correct, is_hint, guessed_at
     FROM guesses
     WHERE round_id = $1
     ORDER BY id ASC`,
    [roundId]
  );
  return res.rows;
}

export async function finalizeLostRound(
  client: PoolClient,
  options: {
    roundId: number;
    playerId: number;
    wrongGuesses: number;
    consecutiveMisses: number;
  }
): Promise<Date | string> {
  const updatedRound = await client.query<{ finished_at: Date | string }>(
    `UPDATE rounds
     SET status = 'lost',
         wrong_guesses = $1,
         consecutive_misses = $2,
         points_earned = 0,
         finished_at = NOW()
     WHERE id = $3
     RETURNING finished_at`,
    [options.wrongGuesses, options.consecutiveMisses, options.roundId]
  );

  await client.query(
    `UPDATE players
     SET rounds_played = rounds_played + 1
     WHERE id = $1`,
    [options.playerId]
  );

  return updatedRound.rows[0].finished_at;
}

export async function cleanupSupersededRoundsForPlayers(
  client: PoolClient,
  playerIds: number[],
  excludeRoundId?: number
): Promise<void> {
  if (playerIds.length === 0) return;

  const openRes = await client.query<{
    id: number;
    player_id: number;
    wrong_guesses: number;
    consecutive_misses: number;
    guess_count: string;
  }>(
    `SELECT r.id, r.player_id, r.wrong_guesses, r.consecutive_misses,
            COUNT(g.id)::text AS guess_count
     FROM rounds r
     LEFT JOIN guesses g ON g.round_id = r.id
     WHERE r.player_id = ANY($1::int[])
       AND r.status = 'in_progress'
       AND ($2::int IS NULL OR r.id <> $2)
     GROUP BY r.id`,
    [playerIds, excludeRoundId ?? null]
  );

  for (const openRow of openRes.rows) {
    if (Number(openRow.guess_count) === 0) {
      await client.query(`DELETE FROM rounds WHERE id = $1`, [openRow.id]);
    } else {
      await finalizeLostRound(client, {
        roundId: openRow.id,
        playerId: openRow.player_id,
        wrongGuesses: Number(openRow.wrong_guesses),
        consecutiveMisses: Number(openRow.consecutive_misses),
      });
    }
  }
}

export async function insertActiveRound(
  client: PoolClient,
  params: {
    userId: string;
    playerId: number;
    wordId: number;
    matchId: number | null;
    rotationNumber: number;
    difficultyTier: DifficultyTier;
  }
) {
  const inserted = await client.query<{
    id: number;
    player_id: number;
    word_id: number;
    match_id: number | null;
    rotation_number: number;
    difficulty_tier: number;
    status: RoundStatus;
    wrong_guesses: number;
    consecutive_misses: number;
    hints_used: number;
    points_earned: number;
    started_at: Date | string;
    finished_at: Date | string | null;
  }>(
    `INSERT INTO rounds (
       user_id, player_id, word_id, match_id, rotation_number, difficulty_tier,
       status, wrong_guesses, consecutive_misses, hints_used, points_earned
     )
     VALUES ($1, $2, $3, $4, $5, $6, 'in_progress', 0, 0, 0, 0)
     RETURNING id, player_id, word_id, match_id, rotation_number, difficulty_tier,
               status, wrong_guesses, consecutive_misses, hints_used,
               points_earned, started_at, finished_at`,
    [
      params.userId,
      params.playerId,
      params.wordId,
      params.matchId,
      params.rotationNumber,
      params.difficultyTier,
    ]
  );

  return inserted.rows[0];
}

export async function getActiveRoundForPlayer(
  playerId: number,
  userId: string = DEFAULT_DEV_HOUSEHOLD_ID
): Promise<RoundView | null> {
  const pool = getPool();
  const res = await pool.query<RoundWithWordRow>(
    `${SELECT_ROUND_WITH_WORD_BASE}
     WHERE r.player_id = $1
       AND r.user_id = $2
       AND r.status = 'in_progress'
     LIMIT 1`,
    [playerId, userId]
  );

  if (res.rows.length === 0) return null;
  const guessRows = await fetchGuesses(pool, res.rows[0].id);
  return buildRoundView(res.rows[0], guessRows);
}

export async function pickWordForPlayerAndTier(
  client: PoolClient,
  playerId: number,
  tier: DifficultyTier,
  userId: string = DEFAULT_DEV_HOUSEHOLD_ID
): Promise<{
  id: number;
  word: string;
  category: string;
  letter_count: number;
}> {
  const { minLen, maxLen } = getTierWordLengthRange(tier);

  // 1. Unplayed Word in target difficulty tier (shared starter Words + this Household's custom Words)
  let wordRes = await client.query<{
    id: number;
    word: string;
    category: string;
    letter_count: number;
  }>(
    `SELECT w.id, w.word, w.category, w.letter_count
     FROM words w
     WHERE (w.user_id IS NULL OR w.user_id = $4)
       AND w.letter_count BETWEEN $2 AND $3
       AND NOT EXISTS (
         SELECT 1 FROM rounds r
         WHERE r.player_id = $1 AND r.word_id = w.id
       )
     ORDER BY RANDOM()
     LIMIT 1`,
    [playerId, minLen, maxLen, userId]
  );

  // 2. Wrap around within target tier
  if (wordRes.rows.length === 0) {
    wordRes = await client.query(
      `SELECT id, word, category, letter_count
       FROM words
       WHERE (user_id IS NULL OR user_id = $3)
         AND letter_count BETWEEN $1 AND $2
       ORDER BY RANDOM()
       LIMIT 1`,
      [minLen, maxLen, userId]
    );
  }

  // 3. Any unplayed Word across Household-visible Word Bank
  if (wordRes.rows.length === 0) {
    wordRes = await client.query(
      `SELECT w.id, w.word, w.category, w.letter_count
       FROM words w
       WHERE (w.user_id IS NULL OR w.user_id = $2)
         AND NOT EXISTS (
           SELECT 1 FROM rounds r
           WHERE r.player_id = $1 AND r.word_id = w.id
         )
       ORDER BY RANDOM()
       LIMIT 1`,
      [playerId, userId]
    );
  }

  // 4. Final wrap around across Household-visible Word Bank
  if (wordRes.rows.length === 0) {
    wordRes = await client.query(
      `SELECT id, word, category, letter_count
       FROM words
       WHERE user_id IS NULL OR user_id = $1
       ORDER BY RANDOM()
       LIMIT 1`,
      [userId]
    );
  }

  if (wordRes.rows.length === 0) {
    throw new ValidationError(
      "The Word Bank is currently empty! Add a Word on the Start Screen to begin."
    );
  }

  return wordRes.rows[0];
}

export async function startOrResumeRound(
  rawPlayerId: unknown,
  options?: {
    matchId?: number | null;
    rotationNumber?: number;
    difficultyTier?: DifficultyTier;
  },
  userId: string = DEFAULT_DEV_HOUSEHOLD_ID
): Promise<{ round: RoundView; resumed: boolean }> {
  const playerId = Number(rawPlayerId);
  if (!Number.isInteger(playerId) || playerId <= 0) {
    throw new ValidationError("A valid Player is required to start a Round.");
  }

  const player = await getPlayerById(playerId, userId);
  if (!player) {
    throw new ValidationError("Player not found. Please select a Player first.");
  }

  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const activeCheck = await client.query<RoundWithWordRow>(
      `${SELECT_ROUND_WITH_WORD_BASE}
       WHERE r.player_id = $1
         AND r.user_id = $2
         AND r.status = 'in_progress'
       LIMIT 1`,
      [playerId, userId]
    );

    if (activeCheck.rows.length > 0) {
      const guesses = await fetchGuesses(client, activeCheck.rows[0].id);
      await client.query("COMMIT");
      return {
        round: buildRoundView(activeCheck.rows[0], guesses),
        resumed: true,
      };
    }

    let tier: DifficultyTier = options?.difficultyTier ?? 1;
    let rotationNumber = options?.rotationNumber ?? 1;
    if (!options?.difficultyTier) {
      rotationNumber = player.roundsPlayed + 1;
      tier = rotationToDifficultyTier(rotationNumber);
    }

    const pickedWord = await pickWordForPlayerAndTier(
      client,
      playerId,
      tier,
      userId
    );
    const insertedRow = await insertActiveRound(client, {
      userId,
      playerId,
      wordId: pickedWord.id,
      matchId: options?.matchId ?? null,
      rotationNumber,
      difficultyTier: tier,
    });

    await client.query("COMMIT");

    return {
      round: buildRoundView(
        {
          ...insertedRow,
          word: pickedWord.word,
          category: pickedWord.category,
          letter_count: pickedWord.letter_count,
        },
        []
      ),
      resumed: false,
    };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function submitGuess(
  rawRoundId: unknown,
  rawLetter: unknown,
  userId: string = DEFAULT_DEV_HOUSEHOLD_ID
): Promise<{
  round: RoundView;
  duplicate: boolean;
  autoHintLetter: string | null;
  newlyUnlockedBadges: BadgeMeta[];
  player: Player;
  scoreboard: Player[];
}> {
  const roundId = Number(rawRoundId);
  if (!Number.isInteger(roundId) || roundId <= 0) {
    throw new ValidationError("A valid Round ID is required.");
  }
  if (typeof rawLetter !== "string") {
    throw new ValidationError("Please guess a single letter from A to Z.");
  }
  const letter = rawLetter.trim().toUpperCase();
  if (!/^[A-Z]$/.test(letter)) {
    throw new ValidationError(
      "Guesses must be a single letter from A to Z (no symbols or numbers)."
    );
  }

  const pool = getPool();
  const client = await pool.connect();
  let playerId = 0;
  let roundView!: RoundView;
  let duplicate = false;
  let autoHintLetter: string | null = null;
  let newlyUnlockedBadges: BadgeMeta[] = [];

  try {
    await client.query("BEGIN");

    const roundRes = await client.query<RoundWithWordRow>(
      `${SELECT_ROUND_WITH_WORD_BASE}
       WHERE r.id = $1
         AND r.user_id = $2
       FOR UPDATE OF r`,
      [roundId, userId]
    );

    if (roundRes.rows.length === 0) {
      throw new ValidationError("Round not found.");
    }

    const row = roundRes.rows[0];
    playerId = row.player_id;
    const tier = rotationToDifficultyTier(Number(row.difficulty_tier ?? 1));

    if (row.status !== "in_progress") {
      throw new ValidationError(
        "This Round has already ended. Start a new Round to keep guessing!"
      );
    }

    const existingGuesses = await fetchGuesses(client, roundId);
    if (existingGuesses.some((g) => g.letter === letter)) {
      duplicate = true;
      roundView = buildRoundView(row, existingGuesses);
      await client.query("COMMIT");
    } else {
      const isCorrect = row.word.includes(letter);
      const insertedGuess = await client.query<GuessRow>(
        `INSERT INTO guesses (round_id, letter, is_correct, is_hint)
         VALUES ($1, $2, $3, false)
         RETURNING letter, is_correct, is_hint, guessed_at`,
        [roundId, letter, isCorrect]
      );

      const allGuesses: GuessRow[] = [
        ...existingGuesses,
        insertedGuess.rows[0],
      ];
      const correctSet = new Set(
        allGuesses.filter((g) => g.is_correct).map((g) => g.letter)
      );
      const nextWrongGuesses = Number(row.wrong_guesses) + (isCorrect ? 0 : 1);
      let nextMissesSinceHint = isCorrect
        ? Number(row.consecutive_misses ?? 0)
        : Number(row.consecutive_misses ?? 0) + 1;
      let nextHintsUsed = Number(row.hints_used ?? 0);

      const solvedAllLetters = [...row.word].every((ch) => correctSet.has(ch));

      let nextStatus: RoundStatus = "in_progress";
      let pointsEarned = 0;
      let finishedAt: Date | string | null = null;

      if (solvedAllLetters) {
        nextStatus = "won";
        pointsEarned = calculateWinPoints(
          row.word.length,
          nextWrongGuesses,
          tier
        );
        const updatedRound = await client.query<{ finished_at: Date | string }>(
          `UPDATE rounds
           SET status = 'won',
               wrong_guesses = $1,
               consecutive_misses = 0,
               points_earned = $2,
               finished_at = NOW()
           WHERE id = $3
           RETURNING finished_at`,
          [nextWrongGuesses, pointsEarned, roundId]
        );
        finishedAt = updatedRound.rows[0].finished_at;

        await client.query(
          `UPDATE players
           SET score = score + $1,
               wins = wins + 1,
               rounds_played = rounds_played + 1
           WHERE id = $2 AND user_id = $3`,
          [pointsEarned, playerId, userId]
        );

        if (row.match_id != null) {
          await client.query(
            `UPDATE match_players
             SET match_score = match_score + $1,
                 rounds_won = rounds_won + 1
             WHERE match_id = $2 AND player_id = $3`,
            [pointsEarned, row.match_id, playerId]
          );
        }

        newlyUnlockedBadges = await evaluateRoundWinBadgesInTransaction(
          client,
          {
            userId,
            playerId,
            roundId,
          }
        );
      } else if (nextWrongGuesses >= MAX_WRONG_GUESSES) {
        nextStatus = "lost";
        pointsEarned = 0;
        finishedAt = await finalizeLostRound(client, {
          roundId,
          playerId,
          wrongGuesses: MAX_WRONG_GUESSES,
          consecutiveMisses: nextMissesSinceHint,
        });
      } else {
        if (nextMissesSinceHint >= 3) {
          const distinctSecretLetters = Array.from(new Set([...row.word]));
          const unrevealedLetters = distinctSecretLetters.filter(
            (ch) => !correctSet.has(ch)
          );

          if (unrevealedLetters.length >= 2) {
            const chosenHint =
              unrevealedLetters[
                Math.floor(Math.random() * unrevealedLetters.length)
              ];
            const hintGuess = await client.query<GuessRow>(
              `INSERT INTO guesses (round_id, letter, is_correct, is_hint)
               VALUES ($1, $2, true, true)
               RETURNING letter, is_correct, is_hint, guessed_at`,
              [roundId, chosenHint]
            );
            allGuesses.push(hintGuess.rows[0]);
            autoHintLetter = chosenHint;
            nextHintsUsed += 1;
          }
          nextMissesSinceHint = 0;
        }

        await client.query(
          `UPDATE rounds
           SET wrong_guesses = $1,
               consecutive_misses = $2,
               hints_used = $3
           WHERE id = $4`,
          [nextWrongGuesses, nextMissesSinceHint, nextHintsUsed, roundId]
        );
      }

      await client.query("COMMIT");

      roundView = buildRoundView(
        {
          ...row,
          status: nextStatus,
          wrong_guesses: nextWrongGuesses,
          consecutive_misses: nextMissesSinceHint,
          hints_used: nextHintsUsed,
          points_earned: pointsEarned,
          finished_at: finishedAt,
        },
        allGuesses
      );
    }
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }

  const [updatedPlayer, scoreboard] = await Promise.all([
    getPlayerById(playerId, userId),
    listScoreboard(userId),
  ]);

  return {
    round: roundView,
    duplicate,
    autoHintLetter,
    newlyUnlockedBadges,
    player: updatedPlayer!,
    scoreboard,
  };
}

export async function revealRoundWord(
  rawRoundId: unknown,
  userId: string = DEFAULT_DEV_HOUSEHOLD_ID
): Promise<{
  round: RoundView;
  player: Player;
  scoreboard: Player[];
}> {
  const roundId = Number(rawRoundId);
  if (!Number.isInteger(roundId) || roundId <= 0) {
    throw new ValidationError("A valid Round ID is required.");
  }

  const pool = getPool();
  const client = await pool.connect();
  let playerId = 0;
  let roundView!: RoundView;

  try {
    await client.query("BEGIN");

    const roundRes = await client.query<RoundWithWordRow>(
      `${SELECT_ROUND_WITH_WORD_BASE}
       WHERE r.id = $1
         AND r.user_id = $2
       FOR UPDATE OF r`,
      [roundId, userId]
    );

    if (roundRes.rows.length === 0) {
      throw new ValidationError("Round not found.");
    }

    const row = roundRes.rows[0];
    playerId = row.player_id;

    if (row.status !== "in_progress") {
      throw new ValidationError("This Round has already ended.");
    }

    const guessRows = await fetchGuesses(client, roundId);
    const finishedAt = await finalizeLostRound(client, {
      roundId,
      playerId,
      wrongGuesses: Number(row.wrong_guesses),
      consecutiveMisses: Number(row.consecutive_misses ?? 0),
    });

    await client.query("COMMIT");

    roundView = buildRoundView(
      {
        ...row,
        status: "lost",
        points_earned: 0,
        finished_at: finishedAt,
      },
      guessRows
    );
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }

  const [updatedPlayer, scoreboard] = await Promise.all([
    getPlayerById(playerId, userId),
    listScoreboard(userId),
  ]);

  return {
    round: roundView,
    player: updatedPlayer!,
    scoreboard,
  };
}
