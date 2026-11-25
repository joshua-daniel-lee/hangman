# Recipe 5: Calculate Tier Bonus Score & Update Match + Career Scores

> **Paired Real Code Module:** `src/server/rounds.ts`

How winning points reward longer **Words**, spare chances, and harder **Rounds**—while losing never takes points away!

## Plain-English Pseudocode

```text
WHEN a Player uncovers every letter of the secret Word:
  1. spareGuesses = 6 - wrong_guesses
  2. tierBonus = +0 (Tier 1), +15 (Tier 2), or +30 (Tier 3)
  3. pointsEarned = (wordLength * 10) + (spareGuesses * 5) + tierBonus
  4. Add pointsEarned to the Player's all-time career Score in "players",
     AND add pointsEarned to their Match Score in "match_players"!
```

## Real TypeScript Code

```ts
export function calculateWinPoints(
  wordLength: number,
  wrongGuesses: number,
  difficultyTier: DifficultyTier = 1
): number {
  const remainingSpareGuesses = Math.max(0, MAX_WRONG_GUESSES - wrongGuesses);
  return (
    wordLength * 10 +
    remainingSpareGuesses * 5 +
    getTierBonus(difficultyTier)
  );
}
```
