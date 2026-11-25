import { getPool } from "./pool";
import { STARTER_WORDS, type SeedWordEntry } from "./starter-words";

export async function seedWordBank(
  entries: SeedWordEntry[] = STARTER_WORDS
): Promise<number> {
  if (entries.length === 0) return 0;

  const pool = getPool();
  const values: Array<string | number> = [];
  const placeholders = entries.map((entry, index) => {
    const normalizedWord = entry.word.trim().toUpperCase();
    const normalizedCategory = entry.category.trim();
    const base = index * 3;
    values.push(normalizedWord, normalizedCategory, normalizedWord.length);
    return `($${base + 1}, $${base + 2}, $${base + 3})`;
  });

  await pool.query(
    `INSERT INTO words (word, category, letter_count)
     VALUES ${placeholders.join(", ")}
     ON CONFLICT (word) DO NOTHING`,
    values
  );

  const countResult = await pool.query<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM words"
  );
  return Number(countResult.rows[0]?.count ?? 0);
}
