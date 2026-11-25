# Recipe 2: Escalating Difficulty Rounds & Multiplayer Rotations

> **Paired Real Code Modules:** `src/server/matches.ts` & `src/server/rounds.ts`

How **Single Player** and **Multiplayer** **Matches** ramp up from Warm-Up (`5–6` letters) to Challenge (`7–8` letters) to Master (`9–10` letters)!

## Plain-English Pseudocode

```text
WHEN a Match starts or advances to the next Player's turn:
  1. Look at the current Rotation number:
       - Rotation 1 -> Difficulty Tier 1 (5 to 6 letters, +0 bonus)
       - Rotation 2 -> Difficulty Tier 2 (7 to 8 letters, +15 bonus)
       - Rotation 3 -> Difficulty Tier 3 (9 to 10 letters, +30 bonus)
  2. Ask the "words" table for a 3rd-to-5th-grade Word in that length tier
     that this Player has NOT played yet (wrapping around within that tier if needed).
  3. In Multiplayer, everyone starts at 0 Match Score so new Players compete fairly,
     and after every Player finishes Rotation 3, the highest Match Score wins the crown!
```

## Real SQL & TypeScript Code

```sql
SELECT w.id, w.word, w.category, w.letter_count
FROM words w
WHERE w.letter_count BETWEEN $2 AND $3
  AND NOT EXISTS (
    SELECT 1 FROM rounds r
    WHERE r.player_id = $1 AND r.word_id = w.id
  )
ORDER BY RANDOM()
LIMIT 1;
```
