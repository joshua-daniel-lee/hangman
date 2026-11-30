import type { BadgeMeta } from "@/shared/badges";
import {
  ValidationError,
  validateCandidateWord,
  validateCategoryName,
} from "@/shared/validation";
import type { Player, WordBankEntry } from "@/types/domain";
import { DEFAULT_DEV_HOUSEHOLD_ID } from "./auth";
import { awardBadgesInTransaction } from "./badges";
import { getPool } from "./db/pool";
import { getPlayerById, listScoreboard } from "./players";

export async function addWordToBank(
  input: {
    word: unknown;
    category: unknown;
    playerId?: unknown;
  },
  userId: string = DEFAULT_DEV_HOUSEHOLD_ID
): Promise<{
  word: WordBankEntry;
  totalWords: number;
  newlyUnlockedBadges: BadgeMeta[];
  scoreboard: Player[];
}> {
  const normalizedWord = validateCandidateWord(input.word);
  const normalizedCategory = validateCategoryName(input.category);

  let authorId: number | null = null;
  let authorName: string | null = null;

  if (input.playerId != null && input.playerId !== "") {
    const parsedId = Number(input.playerId);
    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      throw new ValidationError("Invalid Player ID for Word author.");
    }
    const player = await getPlayerById(parsedId, userId);
    if (!player) {
      throw new ValidationError("Selected Player was not found.");
    }
    authorId = player.id;
    authorName = player.name;
  }

  const pool = getPool();
  const client = await pool.connect();

  let insertedRow!: {
    id: number;
    word: string;
    category: string;
    letter_count: number;
    added_by_player_id: number | null;
    created_at: Date | string;
  };
  let newlyUnlockedBadges: BadgeMeta[] = [];

  try {
    await client.query("BEGIN");

    const existingCheck = await client.query<{ id: number }>(
      `SELECT id
       FROM words
       WHERE word = $1
         AND (user_id IS NULL OR user_id = $2)
       LIMIT 1`,
      [normalizedWord, userId]
    );
    if (existingCheck.rows.length > 0) {
      throw new ValidationError(
        `"${normalizedWord}" is already in the Word Bank! Try adding a brand-new Word.`
      );
    }

    try {
      const res = await client.query<typeof insertedRow>(
        `INSERT INTO words (user_id, word, category, letter_count, added_by_player_id)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, word, category, letter_count, added_by_player_id, created_at`,
        [
          userId,
          normalizedWord,
          normalizedCategory,
          normalizedWord.length,
          authorId,
        ]
      );
      insertedRow = res.rows[0];
    } catch (err: unknown) {
      const pgCode = (err as { code?: string })?.code;
      if (pgCode === "23505") {
        throw new ValidationError(
          `"${normalizedWord}" is already in the Word Bank! Try adding a brand-new Word.`
        );
      }
      throw err;
    }

    if (authorId !== null) {
      newlyUnlockedBadges = await awardBadgesInTransaction(client, {
        userId,
        playerId: authorId,
        badgeIds: ["god-hephaestus"],
      });
    }

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }

  const [countRes, scoreboard] = await Promise.all([
    pool.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count
       FROM words
       WHERE user_id IS NULL OR user_id = $1`,
      [userId]
    ),
    listScoreboard(userId),
  ]);

  return {
    word: {
      id: insertedRow.id,
      word: insertedRow.word,
      category: insertedRow.category,
      letterCount: Number(insertedRow.letter_count),
      addedByPlayerId: insertedRow.added_by_player_id,
      addedByPlayerName: authorName,
      createdAt:
        insertedRow.created_at instanceof Date
          ? insertedRow.created_at.toISOString()
          : String(insertedRow.created_at),
    },
    totalWords: Number(countRes.rows[0]?.count ?? 0),
    newlyUnlockedBadges,
    scoreboard,
  };
}
