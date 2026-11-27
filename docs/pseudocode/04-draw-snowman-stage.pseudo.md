# Recipe 4: Build the 6-Part Snowman with Correct Letter Guesses

> **Paired Real Code Module:** `src/game/character/SnowmanDisplay.ts` & `src/game/scenes/RoundScene.ts`

How Phaser 3 builds your friendly **Snowman** from the snowy ground up as you reveal letters of the secret **Word**!

## Plain-English Pseudocode

```text
WHEN a Player reveals letters of the secret Word:
  1. Start at 0 parts built (showing the frosty snow mound & dotted snow-blueprint).
  2. As revealed letter slots grow toward the full Word length, stack parts 1..5:
       - Part 1: Big Bottom Snowball Base
       - Part 2: Middle Snowball & Teal/Pink Striped Scarf
       - Part 3: Smiling Snowman Head & Carrot Nose
       - Part 4: Lagoon Teal & Strawberry Pink Pom-Pom Beanie
       - Part 5: Left Twig Arm & Aqua Mitten
  3. WHEN the final letter of the Word is solved (Round won!):
       - Reveal Part 6 (Right Twig Arm & Aqua Mitten) — your completed Snowman cheers!
```

## Real TypeScript Code

```ts
export function computeBuiltSnowmanParts(round: RoundView): number {
  if (round.status === "won") return 6;
  const revealedSlots = round.maskedLetters.filter((ch) => ch !== null).length;
  if (revealedSlots <= 0 || round.letterCount <= 0) return 0;
  return Math.min(
    5,
    Math.max(1, Math.round((revealedSlots / round.letterCount) * 6))
  );
}
```
