# Recipe 2: Pick an Unplayed Secret Word

> **Paired Real Code Module:** `src/server/rounds.ts`

How PostgreSQL chooses a 5-to-10-letter **Word** you haven't played yet—and keeps the letters hidden so nobody can peek!

## Plain-English Pseudocode

```text
WHEN a Player starts a Round:
  1. First check the "rounds" table for a Round with status = 'in_progress'.
     IF one exists, resume that Round right where the Player left off!
  2. OTHERWISE ask the "words" table for 1 random Word
     that does NOT appear in any of this Player's past "rounds".
  3. IF the Player has already played EVERY Word in the Word Bank:
       Wrap around and pick 1 random Word from the whole "words" table.
  4. INSERT a new row into "rounds" with:
       - player_id (who is playing)
       - word_id (which secret Word row was chosen)
       - status = 'in_progress' and wrong_guesses = 0
  5. Send ONLY the Category and blank slots [null, null, ...] to the browser
     so the secret Word stays hidden!
```

## Real TypeScript & SQL Code

```sql
SELECT w.id, w.word, w.category, w.letter_count
FROM words w
WHERE NOT EXISTS (
  SELECT 1 FROM rounds r
  WHERE r.player_id = $1 AND r.word_id = w.id
)
ORDER BY RANDOM()
LIMIT 1;

INSERT INTO rounds (player_id, word_id, status, wrong_guesses, points_earned)
VALUES ($1, $2, 'in_progress', 0, 0);
```
