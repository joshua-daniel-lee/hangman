# Recipe 6: Add a New Word to the Word Bank

> **Paired Real Code Module:** `src/server/words.ts`

How both TypeScript code AND PostgreSQL `CHECK` constraints guard the 5-to-10-letter no-symbols rule.

## Plain-English Pseudocode

```text
WHEN a Player submits a new Word for the Word Bank:
  1. Trim spaces and convert every letter to UPPERCASE.
  2. Check our Word Bank rules:
       - ONLY letters A through Z (no spaces, hyphens, apostrophes, or numbers)
       - Length MUST be between 5 and 10 letters
       - Category MUST not be blank
  3. INSERT into the "words" table with:
       (word, category, letter_count, added_by_player_id)
  4. Even if someone tries to sneak "CAT" or "DON'T" straight into PostgreSQL
     using pgweb, the database's own CHECK (word ~ '^[A-Z]{5,10}$') rule
     blocks bad data automatically!
```

## Real TypeScript & SQL Code

```ts
const normalizedWord = input.word.trim().toUpperCase();
if (!/^[A-Z]{5,10}$/.test(normalizedWord)) {
  throw new ValidationError("Words must be 5 to 10 A-Z letters with no symbols!");
}

await pool.query(
  `INSERT INTO words (word, category, letter_count, added_by_player_id)
   VALUES ($1, $2, $3, $4)`,
  [normalizedWord, normalizedCategory, normalizedWord.length, authorId]
);
```
