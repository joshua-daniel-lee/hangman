import {
  ValidationError,
  validateCandidateWord,
  validateCategoryName,
} from "@/shared/validation";
import type { TelemetryEnvelope, WordBankEntry } from "@/types/domain";
import { getPool } from "./db/pool";
import { XRayCollector } from "./db/xray";
import { getPlayerById } from "./players";

export async function addWordToBank(input: {
  word: unknown;
  category: unknown;
  playerId?: unknown;
}): Promise<{ word: WordBankEntry; totalWords: number } & TelemetryEnvelope> {
  const normalizedWord = validateCandidateWord(input.word);
  const normalizedCategory = validateCategoryName(input.category);

  const xray = new XRayCollector();
  let authorId: number | null = null;
  let authorName: string | null = null;

  if (input.playerId != null && input.playerId !== "") {
    const parsedId = Number(input.playerId);
    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      throw new ValidationError("Invalid Player ID for Word author.");
    }
    const player = await getPlayerById(parsedId, xray);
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
    const res = await xray.query<typeof insertedRow>(pool, {
      summary: `Inserted new ${normalizedWord.length}-letter Word "${normalizedWord}" (Category "${normalizedCategory}") into the words table${authorName ? ` credited to ${authorName}` : ""}!`,
      tables: ["words"],
      sql: `INSERT INTO words (word, category, letter_count, added_by_player_id)
            VALUES ($1, $2, $3, $4)
            RETURNING id, word, category, letter_count, added_by_player_id, created_at`,
      params: [
        normalizedWord,
        normalizedCategory,
        normalizedWord.length,
        authorId,
      ],
    });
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

  const countRes = await xray.query<{ count: string }>(pool, {
    summary: "Counted updated total Words in the Word Bank.",
    tables: ["words"],
    sql: "SELECT COUNT(*)::text AS count FROM words",
  });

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
    xrayEntries: xray.getEntries(),
    activeRecipeId: "add-word-to-bank",
  };
}
