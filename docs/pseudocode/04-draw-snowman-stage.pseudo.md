# Recipe 4: Stack the 6-Part Snowman on the Winter Zoo Stage

> **Paired Real Code Module:** `src/game/character/SnowmanDisplay.ts` & `src/game/assets/ArtProcessor.ts`

How Phaser 3 removes the white JPEG background via corner flood-fill and stacks one friendly **Snowman** part from the snowy ground up for each missed **Guess**.

## Plain-English Pseudocode

```text
WHEN wrong_guesses changes on the Winter Zoo Stage:
  1. Always draw the frosty snow mound at 0 misses.
  2. Reveal 1 Snowman part from the ground up for each missed Guess:
       - Miss 1: Big Bottom Snowball Base
       - Miss 2: Middle Snowball & Teal/Pink Striped Scarf
       - Miss 3: Smiling Snowman Head & Carrot Nose
       - Miss 4: Lagoon Teal & Strawberry Pink Pom-Pom Beanie
       - Miss 5: Left Twig Arm & Aqua Mitten
       - Miss 6: Right Twig Arm & Aqua Mitten — Snowman waves you to the cozy lodge!
```

## Real TypeScript Code

```ts
this.partSprites.forEach((sprite, idx) => {
  sprite.setVisible(idx + 1 <= this.currentCount);
});
```
