import {
  ValidationError,
  validateCandidateWord,
  validateCategoryName,
} from "@/shared/validation";
import type { WordBankEntry } from "@/types/domain";
import { getPool } from "./db/pool";
import { getPlayerById } from "./players";

export async function addWordToBank(input: {
  word: unknown;
  category: unknown;
  playerId?: unknown;
}): Promise<{ word: WordBankEntry; totalWords: number }> {
  const normalizedWord = validateCandidateWord(input.word);
  const normalizedCategory = validateCategoryName(input.category);

  let authorId: number | null = null;
  let authorName: string | null = null;

  if (input.playerId != null && input.playerId !== "") {
    const parsedId = Number(input.playerId);
    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      throw new ValidationError("Invalid Player ID for Word author.");
    }
    const player = await getPlayerById(parsedId);
    if (!player) {
      throw new ValidationError("Selected Player was not found.");
    }
    authorId = player.id;
    authorName = player.name;
  }

  const pool = getPool();
  let insertedRow: {
    id: number;
    word: string;
    category: string;
    letter_count: number;
    added_by_player_id: number | null;
    created_at: Date | string;
  };

  try {
    const res = await pool.query<typeof insertedRow>(
      `INSERT INTO words (word, category, letter_count, added_by_player_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, word, category, letter_count, added_by_player_id, created_at`,
      [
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

  const countRes = await pool.query<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM words"
  );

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
  };
}
