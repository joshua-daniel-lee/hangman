# Recipe 4: Assemble the 6-Part Zookeeper on the Sunny Zoo Stage

> **Paired Real Code Module:** `src/game/character/ZookeeperDisplay.ts`

How Phaser 3 draws one friendly **Zookeeper** part for each missed **Guess** (either from your Gemini PNG in `public/assets/zookeeper/` or built-in storybook vector art).

## Plain-English Pseudocode

```text
WHEN wrong_guesses changes on the Sunny Zoo Stage:
  1. Always draw the Sunny Zoo archway at 0 misses.
  2. Reveal 1 Zookeeper part for each missed Guess:
       - Miss 1: Safari Hat
       - Miss 2: Friendly Zookeeper Head
       - Miss 3: Lagoon Teal Shirt & Khaki Vest
       - Miss 4: Left Waving Arm
       - Miss 5: Right Arm & Strawberry Pink Treat Bucket
       - Miss 6: Safari Boots — the Zookeeper waves and guides your Animal Avatar home!
```

## Real TypeScript Code

```ts
if (this.currentCount >= 1) this.drawSafariHat(g);
if (this.currentCount >= 2) this.drawZookeeperHead(g);
if (this.currentCount >= 3) this.drawVestTorso(g);
if (this.currentCount >= 4) this.drawLeftArm(g);
if (this.currentCount >= 5) this.drawRightArmWithBucket(g);
if (this.currentCount >= 6) this.drawSafariBoots(g);
```
