import { getPool } from "./pool";
import { STARTER_WORDS, type SeedWordEntry } from "./starter-words";

export async function seedWordBank(
  entries: readonly SeedWordEntry[] = STARTER_WORDS
): Promise<number> {
  const pool = getPool();

  for (const entry of entries) {
    const normalizedWord = entry.word.trim().toUpperCase();
    const normalizedCategory = entry.category.trim();
    await pool.query(
      `INSERT INTO words (user_id, word, category, letter_count, added_by_player_id)
       VALUES (NULL, $1, $2, $3, NULL)
       ON CONFLICT (word) WHERE user_id IS NULL DO UPDATE
         SET category = EXCLUDED.category,
             letter_count = EXCLUDED.letter_count`,
      [normalizedWord, normalizedCategory, normalizedWord.length]
    );
  }

  const countRes = await pool.query<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM words WHERE user_id IS NULL"
  );
  return Number(countRes.rows[0]?.count ?? 0);
}
