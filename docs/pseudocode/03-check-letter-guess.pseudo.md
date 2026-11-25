# Recipe 3: Check a Letter Guess

> **Paired Real Code Module:** `src/server/rounds.ts`

What happens inside a database transaction each time you click an `A–Z` pill or press a letter key.

## Plain-English Pseudocode

```text
WHEN a Player guesses a letter (A to Z):
  1. Convert the letter to UPPERCASE.
  2. Look up all previous Guesses for this Round in the "guesses" table.
  3. IF this letter was ALREADY guessed:
       Shake the letter pill gently and do NOT count a miss!
  4. Check if the secret Word contains the guessed letter:
       - IF YES: is_correct = true  (it's a HIT!)
       - IF NO:  is_correct = false (it's a MISS!)
  5. INSERT a new row into the "guesses" table with:
       (round_id, letter, is_correct)
  6. Reveal every slot in the Word that matches any correct letter so far.
```

## Real TypeScript & SQL Code

```ts
const isCorrect = secretWord.includes(letter);

await client.query(
  `INSERT INTO guesses (round_id, letter, is_correct)
   VALUES ($1, $2, $3)`,
  [roundId, letter, isCorrect]
);

const maskedLetters = [...secretWord].map((ch) =>
  correctLetters.has(ch) ? ch : null
);
```
