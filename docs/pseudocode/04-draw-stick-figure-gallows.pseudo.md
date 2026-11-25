# Recipe 4: Draw the Stick Figure on the Gallows

> **Paired Real Code Module:** `src/game/character/StickFigureDisplay.ts`

How Phaser 3 draws one stick-figure body part at a time for each missed **Guess** (up to 6 chances).

## Plain-English Pseudocode

```text
WHEN wrong_guesses changes on the Phaser stage:
  1. Always draw the wooden Gallows stand first (even at 0 misses).
  2. Check how many missed Guesses the Round has:
       - IF misses >= 1: draw the Head + friendly face
       - IF misses >= 2: draw the Body (torso line)
       - IF misses >= 3: draw the Left Arm
       - IF misses >= 4: draw the Right Arm
       - IF misses >= 5: draw the Left Leg
       - IF misses >= 6: draw the Right Leg + silly dizzy wobble!
  3. Because drawing lives behind the CharacterDisplay interface,
     we can swap this stick figure for a custom character sprite later!
```

## Real TypeScript & SQL Code

```ts
if (this.currentCount >= 1) this.drawHead(g, cx, headY);
if (this.currentCount >= 2) this.drawLine(g, cx, -39, cx, 24);
if (this.currentCount >= 3) this.drawLine(g, cx, -22, cx - 28, 6);
if (this.currentCount >= 4) this.drawLine(g, cx, -22, cx + 28, 6);
if (this.currentCount >= 5) this.drawLine(g, cx, 24, cx - 24, 72);
if (this.currentCount >= 6) this.drawLine(g, cx, 24, cx + 24, 72);
```
