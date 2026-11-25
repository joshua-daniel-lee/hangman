import type { PseudocodeRecipeId } from "@/learning/pseudocode-recipes";
import type { DatabaseXRayEntry, WordBankEntry } from "@/types/domain";
import { getPool } from "./db/pool";
import { XRayCollector } from "./db/xray";
import { getPlayerById, ValidationError } from "./players";

export async function getWordBankSummary(): Promise<{
  totalWords: number;
  categories: string[];
  xrayEntries: DatabaseXRayEntry[];
  activeRecipeId: PseudocodeRecipeId;
}> {
  const pool = getPool();
  const xray = new XRayCollector();

  const countRes = await xray.query<{ count: string }>(pool, {
    summary: "Counted how many playable Words are stored in the words table.",
    tables: ["words"],
    sql: "SELECT COUNT(*)::text AS count FROM words",
  });

  const catRes = await xray.query<{ category: string }>(pool, {
    summary: "Listed all unique Categories available in the words table.",
    tables: ["words"],
    sql: "SELECT DISTINCT category FROM words ORDER BY category ASC",
  });

  return {
    totalWords: Number(countRes.rows[0]?.count ?? 0),
    categories: catRes.rows.map((r) => r.category),
    xrayEntries: xray.getEntries(),
    activeRecipeId: "add-word-to-bank",
  };
}

export async function addWordToBank(input: {
  word: unknown;
  category: unknown;
  playerId?: unknown;
}): Promise<{
  word: WordBankEntry;
  totalWords: number;
  xrayEntries: DatabaseXRayEntry[];
  activeRecipeId: PseudocodeRecipeId;
}> {
  if (typeof input.word !== "string" || input.word.trim().length === 0) {
    throw new ValidationError(
      "Please enter a Word between 5 and 10 letters long."
    );
  }

  const normalizedWord = input.word.trim().toUpperCase();

  if (!/^[A-Z]+$/.test(normalizedWord)) {
    throw new ValidationError(
      "Words can only use letters A to Z — no spaces, numbers, hyphens, or apostrophes!"
    );
  }

  if (normalizedWord.length < 5 || normalizedWord.length > 10) {
    throw new ValidationError(
      `Words must be between 5 and 10 letters long (yours has ${normalizedWord.length} letters).`
    );
  }

  if (
    typeof input.category !== "string" ||
    input.category.trim().length === 0
  ) {
    throw new ValidationError(
      "Please enter or choose a Category (like Animals, Space, or Food)."
    );
  }

  const normalizedCategory = input.category.trim().replace(/\s+/g, " ");
  if (normalizedCategory.length > 30) {
    throw new ValidationError("Category names must be 30 characters or fewer.");
  }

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
