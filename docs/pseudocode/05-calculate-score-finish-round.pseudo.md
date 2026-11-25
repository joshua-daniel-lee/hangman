# Recipe 5: Calculate Score & Finish a Round

> **Paired Real Code Module:** `src/server/rounds.ts`

How winning points are calculated so you can check the math in your head—and why losing never takes points away!

## Plain-English Pseudocode

```text
AFTER recording a Guess (or clicking Reveal Word):
  1. IF every letter in the secret Word has been uncovered:
       - spareGuesses = 6 - wrong_guesses
       - pointsEarned = (wordLength * 10) + (spareGuesses * 5)
       - UPDATE "rounds" SET status = 'won', points_earned = pointsEarned
       - UPDATE "players" SET
           score = score + pointsEarned,
           wins = wins + 1,
           rounds_played = rounds_played + 1
       - Play the happy celebration bounce and reveal the full Word!
  2. ELSE IF wrong_guesses reaches 6 (or Player clicked Reveal Word):
       - pointsEarned = 0  (Score NEVER goes down!)
       - UPDATE "rounds" SET status = 'lost', points_earned = 0
       - UPDATE "players" SET rounds_played = rounds_played + 1
       - Reveal the secret Word so you can learn it for next time!
```

## Real TypeScript & SQL Code

```ts
const remainingSpareGuesses = Math.max(0, 6 - wrongGuesses);
const pointsEarned = wordLength * 10 + remainingSpareGuesses * 5;

await client.query(
  `UPDATE players
   SET score = score + $1,
       wins = wins + 1,
       rounds_played = rounds_played + 1
   WHERE id = $2`,
  [pointsEarned, playerId]
);
```
