# Recipe 3: Check a Letter Guess & Trigger the 3-Miss Auto-Hint

> **Paired Real Code Module:** `src/server/rounds.ts`

How the game checks your **Guess** and gives you a free **Auto-Hint** letter if you miss 3 times in a row!

## Plain-English Pseudocode

```text
WHEN a Player guesses a letter (A to Z):
  1. If the letter was already guessed, gently shake the pill with zero penalty!
  2. Check if the secret Word contains the letter:
       - IF HIT:  reveal all matching tiles, build more of your Snowman, and reset consecutive_misses = 0!
       - IF MISS: use 1 of your 6 chances (wrong_guesses + 1) AND add 1 to consecutive_misses.
  3. IF wrong_guesses reaches 6:
       - Out of chances! Keep the partial Snowman parts built so far and reveal the Word (0 points).
  4. ELSE IF consecutive_misses reaches 3 (and at least 2 distinct letters are still hidden):
       - Pick 1 hidden letter at random as a free Auto-Hint!
       - Save it in "guesses" with is_hint = true, reveal all its slots,
         and reset consecutive_misses = 0!
```

## Real TypeScript & SQL Code

```ts
if (nextConsecutiveMisses >= 3) {
  const unrevealedLetters = distinctSecretLetters.filter(
    (ch) => !correctSet.has(ch)
  );
  if (unrevealedLetters.length >= 2) {
    const chosenHint =
      unrevealedLetters[Math.floor(Math.random() * unrevealedLetters.length)];
    await client.query(
      `INSERT INTO guesses (round_id, letter, is_correct, is_hint)
       VALUES ($1, $2, true, true)`,
      [roundId, chosenHint]
    );
    autoHintLetter = chosenHint;
  }
  nextConsecutiveMisses = 0;
}
```
