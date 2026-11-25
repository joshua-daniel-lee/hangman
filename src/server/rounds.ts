import type { PoolClient } from "pg";
import type { PseudocodeRecipeId } from "@/learning/pseudocode-recipes";
import type {
  DatabaseXRayEntry,
  GuessRecord,
  Player,
  RoundStatus,
  RoundView,
} from "@/types/domain";
import { getPool } from "./db/pool";
import { XRayCollector } from "./db/xray";
import { getPlayerById, listScoreboard, ValidationError } from "./players";

export const MAX_WRONG_GUESSES = 6;

interface RoundWithWordRow {
  id: number;
  player_id: number;
  word_id: number;
  status: RoundStatus;
  wrong_guesses: number;
  points_earned: number;
  started_at: Date | string;
  finished_at: Date | string | null;
  word: string;
  category: string;
  letter_count: number;
}

interface GuessRow {
  letter: string;
  is_correct: boolean;
  guessed_at: Date | string;
}

function toIso(value: Date | string | null): string | null {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

function buildRoundView(
  row: RoundWithWordRow,
  guessRows: GuessRow[]
): RoundView {
  const guessedLetters: GuessRecord[] = guessRows.map((g) => ({
    letter: g.letter,
    isCorrect: g.is_correct,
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
    status: row.status,
    category: row.category,
    letterCount: Number(row.letter_count),
    maskedLetters,
    guessedLetters,
    wrongGuesses: Number(row.wrong_guesses),
    maxWrongGuesses: MAX_WRONG_GUESSES,
    pointsEarned: Number(row.points_earned),
    revealedWord: isComplete ? row.word : null,
    startedAt: toIso(row.started_at) ?? new Date().toISOString(),
    finishedAt: toIso(row.finished_at),
  };
}

async function fetchGuesses(
  queryable: { query: PoolClient["query"] },
  roundId: number,
  xray?: XRayCollector
): Promise<GuessRow[]> {
  const sql = `SELECT letter, is_correct, guessed_at
               FROM guesses
               WHERE round_id = $1
               ORDER BY id ASC`;
  const res = xray
    ? await xray.query<GuessRow>(queryable, {
        summary: `Loaded all previous letter Guesses saved for Round #${roundId}.`,
        tables: ["guesses"],
        sql,
        params: [roundId],
      })
    : await queryable.query<GuessRow>(sql, [roundId]);
  return res.rows;
}

export function calculateWinPoints(
  wordLength: number,
  wrongGuesses: number
): number {
  const remainingSpareGuesses = Math.max(0, MAX_WRONG_GUESSES - wrongGuesses);
  return wordLength * 10 + remainingSpareGuesses * 5;
}

export async function getActiveRoundForPlayer(
  playerId: number,
  xray?: XRayCollector
): Promise<RoundView | null> {
  const pool = getPool();
  const sql = `SELECT r.id, r.player_id, r.word_id, r.status, r.wrong_guesses,
                      r.points_earned, r.started_at, r.finished_at,
                      w.word, w.category, w.letter_count
               FROM rounds r
               JOIN words w ON w.id = r.word_id
               WHERE r.player_id = $1 AND r.status = 'in_progress'
               LIMIT 1`;
  const res = xray
    ? await xray.query<RoundWithWordRow>(pool, {
        summary: `Checked if Player #${playerId} already has an unfinished Round in the rounds table.`,
        tables: ["rounds", "words"],
        sql,
        params: [playerId],
      })
    : await pool.query<RoundWithWordRow>(sql, [playerId]);

  if (res.rows.length === 0) return null;
  const guessRows = await fetchGuesses(pool, res.rows[0].id, xray);
  return buildRoundView(res.rows[0], guessRows);
}

export async function startOrResumeRound(rawPlayerId: unknown): Promise<{
  round: RoundView;
  resumed: boolean;
  xrayEntries: DatabaseXRayEntry[];
  activeRecipeId: PseudocodeRecipeId;
}> {
  const playerId = Number(rawPlayerId);
  if (!Number.isInteger(playerId) || playerId <= 0) {
    throw new ValidationError("A valid Player is required to start a Round.");
  }

  const xray = new XRayCollector();
  const player = await getPlayerById(playerId, xray);
  if (!player) {
    throw new ValidationError("Player not found. Please select a Player first.");
  }

  const pool = getPool();
  const client = await pool.connect();
  let secretWordToMask: string | null = null;

  try {
    await client.query("BEGIN");

    const activeCheck = await xray.query<RoundWithWordRow>(client, {
      summary: `Checked if ${player.name} already has an in_progress Round to resume.`,
      tables: ["rounds", "words"],
      sql: `SELECT r.id, r.player_id, r.word_id, r.status, r.wrong_guesses,
                   r.points_earned, r.started_at, r.finished_at,
                   w.word, w.category, w.letter_count
            FROM rounds r
            JOIN words w ON w.id = r.word_id
            WHERE r.player_id = $1 AND r.status = 'in_progress'
            LIMIT 1`,
      params: [playerId],
    });

    if (activeCheck.rows.length > 0) {
      secretWordToMask = activeCheck.rows[0].word;
      const guesses = await fetchGuesses(client, activeCheck.rows[0].id, xray);
      await client.query("COMMIT");
      return {
        round: buildRoundView(activeCheck.rows[0], guesses),
        resumed: true,
        xrayEntries: xray.getEntries({ maskSecretWord: secretWordToMask }),
        activeRecipeId: "pick-unplayed-secret-word",
      };
    }

    // 1. Prefer Words this Player has not played yet
    let wordRes = await xray.query<{
      id: number;
      word: string;
      category: string;
      letter_count: number;
    }>(client, {
      summary: `Asked the words table for a random secret Word that ${player.name} has not played yet.`,
      tables: ["words", "rounds"],
      sql: `SELECT w.id, w.word, w.category, w.letter_count
            FROM words w
            WHERE NOT EXISTS (
              SELECT 1 FROM rounds r
              WHERE r.player_id = $1 AND r.word_id = w.id
            )
            ORDER BY RANDOM()
            LIMIT 1`,
      params: [playerId],
    });

    // 2. Wrap around cleanly once the Player has seen every Word in the Word Bank
    if (wordRes.rows.length === 0) {
      wordRes = await xray.query(client, {
        summary: `${player.name} has seen the whole Word Bank! Wrapped around to pick a random Word from all words.`,
        tables: ["words"],
        sql: `SELECT id, word, category, letter_count
              FROM words
              ORDER BY RANDOM()
              LIMIT 1`,
      });
    }

    if (wordRes.rows.length === 0) {
      throw new ValidationError(
        "The Word Bank is currently empty! Add a Word to begin playing."
      );
    }

    const pickedWord = wordRes.rows[0];
    secretWordToMask = pickedWord.word;

    const insertRound = await xray.query<{
      id: number;
      player_id: number;
      word_id: number;
      status: RoundStatus;
      wrong_guesses: number;
      points_earned: number;
      started_at: Date | string;
      finished_at: Date | string | null;
    }>(client, {
      summary: `Created a new in_progress Round in rounds linked to Word #${pickedWord.id} (${pickedWord.letter_count} letters, Category "${pickedWord.category}").`,
      tables: ["rounds"],
      sql: `INSERT INTO rounds (player_id, word_id, status, wrong_guesses, points_earned)
            VALUES ($1, $2, 'in_progress', 0, 0)
            RETURNING id, player_id, word_id, status, wrong_guesses, points_earned, started_at, finished_at`,
      params: [playerId, pickedWord.id],
    });

    await client.query("COMMIT");

    const combined: RoundWithWordRow = {
      ...insertRound.rows[0],
      word: pickedWord.word,
      category: pickedWord.category,
      letter_count: pickedWord.letter_count,
    };

    return {
      round: buildRoundView(combined, []),
      resumed: false,
      xrayEntries: xray.getEntries({ maskSecretWord: secretWordToMask }),
      activeRecipeId: "pick-unplayed-secret-word",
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
  rawLetter: unknown
): Promise<{
  round: RoundView;
  duplicate: boolean;
  player: Player;
  scoreboard: Player[];
  xrayEntries: DatabaseXRayEntry[];
  activeRecipeId: PseudocodeRecipeId;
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
  const xray = new XRayCollector();
  let playerId = 0;
  let roundView!: RoundView;
  let duplicate = false;
  let secretWord = "";

  try {
    await client.query("BEGIN");

    const roundRes = await xray.query<RoundWithWordRow>(client, {
      summary: `Joined rounds with words for Round #${roundId} so PostgreSQL can check if '${letter}' is in the secret Word.`,
      tables: ["rounds", "words"],
      sql: `SELECT r.id, r.player_id, r.word_id, r.status, r.wrong_guesses,
                   r.points_earned, r.started_at, r.finished_at,
                   w.word, w.category, w.letter_count
            FROM rounds r
            JOIN words w ON w.id = r.word_id
            WHERE r.id = $1
            FOR UPDATE OF r`,
      params: [roundId],
    });

    if (roundRes.rows.length === 0) {
      throw new ValidationError("Round not found.");
    }

    const row = roundRes.rows[0];
    playerId = row.player_id;
    secretWord = row.word;

    if (row.status !== "in_progress") {
      throw new ValidationError(
        "This Round has already ended. Start a new Round to keep guessing!"
      );
    }

    const existingGuesses = await fetchGuesses(client, roundId, xray);
    if (existingGuesses.some((g) => g.letter === letter)) {
      duplicate = true;
      roundView = buildRoundView(row, existingGuesses);
      await client.query("COMMIT");
    } else {
      const isCorrect = row.word.includes(letter);
      const insertedGuess = await xray.query<GuessRow>(client, {
        summary: isCorrect
          ? `Saved Guess '${letter}' (hit!) into the guesses table for Round #${roundId}.`
          : `Saved Guess '${letter}' (miss!) into the guesses table for Round #${roundId}.`,
        tables: ["guesses"],
        sql: `INSERT INTO guesses (round_id, letter, is_correct)
              VALUES ($1, $2, $3)
              RETURNING letter, is_correct, guessed_at`,
        params: [roundId, letter, isCorrect],
      });

      const allGuesses = [...existingGuesses, insertedGuess.rows[0]];
      const correctSet = new Set(
        allGuesses.filter((g) => g.is_correct).map((g) => g.letter)
      );
      const nextWrongGuesses = Number(row.wrong_guesses) + (isCorrect ? 0 : 1);
      const solvedAllLetters = [...row.word].every((ch) => correctSet.has(ch));

      let nextStatus: RoundStatus = "in_progress";
      let pointsEarned = 0;
      let finishedAt: Date | string | null = null;

      if (solvedAllLetters) {
        nextStatus = "won";
        pointsEarned = calculateWinPoints(row.word.length, nextWrongGuesses);
        const updatedRound = await xray.query<{ finished_at: Date | string }>(
          client,
          {
            summary: `All letters uncovered! Marked Round #${roundId} as 'won' and recorded +${pointsEarned} points.`,
            tables: ["rounds"],
            sql: `UPDATE rounds
                  SET status = 'won',
                      wrong_guesses = $1,
                      points_earned = $2,
                      finished_at = NOW()
                  WHERE id = $3
                  RETURNING finished_at`,
            params: [nextWrongGuesses, pointsEarned, roundId],
          }
        );
        finishedAt = updatedRound.rows[0].finished_at;

        await xray.query(client, {
          summary: `Added +${pointsEarned} points, +1 win, and +1 round played to Player #${playerId} in players.`,
          tables: ["players"],
          sql: `UPDATE players
                SET score = score + $1,
                    wins = wins + 1,
                    rounds_played = rounds_played + 1
                WHERE id = $2`,
          params: [pointsEarned, playerId],
        });
      } else if (nextWrongGuesses >= MAX_WRONG_GUESSES) {
        nextStatus = "lost";
        pointsEarned = 0;
        const updatedRound = await xray.query<{ finished_at: Date | string }>(
          client,
          {
            summary: `Reached ${MAX_WRONG_GUESSES} missed Guesses — marked Round #${roundId} as 'lost' with 0 points.`,
            tables: ["rounds"],
            sql: `UPDATE rounds
                  SET status = 'lost',
                      wrong_guesses = $1,
                      points_earned = 0,
                      finished_at = NOW()
                  WHERE id = $2
                  RETURNING finished_at`,
            params: [MAX_WRONG_GUESSES, roundId],
          }
        );
        finishedAt = updatedRound.rows[0].finished_at;

        await xray.query(client, {
          summary: `Added +1 to rounds_played for Player #${playerId} without subtracting any Score.`,
          tables: ["players"],
          sql: `UPDATE players
                SET rounds_played = rounds_played + 1
                WHERE id = $1`,
          params: [playerId],
        });
      } else {
        await xray.query(client, {
          summary: `Updated wrong_guesses to ${nextWrongGuesses} on Round #${roundId}.`,
          tables: ["rounds"],
          sql: `UPDATE rounds
                SET wrong_guesses = $1
                WHERE id = $2`,
          params: [nextWrongGuesses, roundId],
        });
      }

      await client.query("COMMIT");

      roundView = buildRoundView(
        {
          ...row,
          status: nextStatus,
          wrong_guesses: nextWrongGuesses,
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

  const updatedPlayer = await getPlayerById(playerId, xray);
  const scoreboard = await listScoreboard(xray);

  const lastGuess =
    roundView.guessedLetters[roundView.guessedLetters.length - 1];
  let activeRecipeId: PseudocodeRecipeId = "check-letter-guess";
  if (roundView.status === "won" || roundView.status === "lost") {
    activeRecipeId = "calculate-score-finish-round";
  } else if (!duplicate && lastGuess && !lastGuess.isCorrect) {
    activeRecipeId = "draw-stick-figure-gallows";
  }

  return {
    round: roundView,
    duplicate,
    player: updatedPlayer!,
    scoreboard,
    xrayEntries: xray.getEntries({
      maskSecretWord: roundView.status === "in_progress" ? secretWord : null,
    }),
    activeRecipeId,
  };
}

export async function revealRoundWord(rawRoundId: unknown): Promise<{
  round: RoundView;
  player: Player;
  scoreboard: Player[];
  xrayEntries: DatabaseXRayEntry[];
  activeRecipeId: PseudocodeRecipeId;
}> {
  const roundId = Number(rawRoundId);
  if (!Number.isInteger(roundId) || roundId <= 0) {
    throw new ValidationError("A valid Round ID is required.");
  }

  const pool = getPool();
  const client = await pool.connect();
  const xray = new XRayCollector();
  let playerId = 0;
  let roundView!: RoundView;

  try {
    await client.query("BEGIN");

    const roundRes = await xray.query<RoundWithWordRow>(client, {
      summary: `Fetched Round #${roundId} and its linked Word from rounds and words to reveal the answer.`,
      tables: ["rounds", "words"],
      sql: `SELECT r.id, r.player_id, r.word_id, r.status, r.wrong_guesses,
                   r.points_earned, r.started_at, r.finished_at,
                   w.word, w.category, w.letter_count
            FROM rounds r
            JOIN words w ON w.id = r.word_id
            WHERE r.id = $1
            FOR UPDATE OF r`,
      params: [roundId],
    });

    if (roundRes.rows.length === 0) {
      throw new ValidationError("Round not found.");
    }

    const row = roundRes.rows[0];
    playerId = row.player_id;

    if (row.status !== "in_progress") {
      throw new ValidationError("This Round has already ended.");
    }

    const guessRows = await fetchGuesses(client, roundId, xray);
    const updated = await xray.query<{ finished_at: Date | string }>(client, {
      summary: `Ended Round #${roundId} as 'lost' (0 points) so the secret Word "${row.word}" could be revealed.`,
      tables: ["rounds"],
      sql: `UPDATE rounds
            SET status = 'lost',
                points_earned = 0,
                finished_at = NOW()
            WHERE id = $1
            RETURNING finished_at`,
      params: [roundId],
    });

    await xray.query(client, {
      summary: `Incremented rounds_played for Player #${playerId} while keeping their Score safe.`,
      tables: ["players"],
      sql: `UPDATE players
            SET rounds_played = rounds_played + 1
            WHERE id = $1`,
      params: [playerId],
    });

    await client.query("COMMIT");

    roundView = buildRoundView(
      {
        ...row,
        status: "lost",
        points_earned: 0,
        finished_at: updated.rows[0].finished_at,
      },
      guessRows
    );
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }

  const updatedPlayer = await getPlayerById(playerId, xray);
  const scoreboard = await listScoreboard(xray);

  return {
    round: roundView,
    player: updatedPlayer!,
    scoreboard,
    xrayEntries: xray.getEntries(),
    activeRecipeId: "calculate-score-finish-round",
  };
}
