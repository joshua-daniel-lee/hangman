# Gemini Art & Zookeeper Construction Guide

This game is pre-wired to automatically detect custom PNG artwork you generate with **Gemini**! Until you drop an image into `public/assets/`, Phaser automatically draws built-in Lagoon Teal & Strawberry Pink vector illustrations—and the moment you add a PNG, Phaser switches to your artwork with **zero code edits**.

---

## 1. Master Style Prefix (Include at the Top of Every Gemini Prompt)

Copy and paste this shared style block at the start of each prompt so all 8 **Animal Avatars** and the **Zookeeper** look like they belong to the exact same game:

```text
Children's picture-book 2D game illustration, bright sunny Light Mode palette featuring vibrant Lagoon Teal (#008B99), soft Aqua (#D9F7FA), warm Strawberry Pink (#FF4D8D), and crisp Deep Teal (#003B44) clean outlines. Cheerful, wholesome 3rd-to-5th-grade Nintendo/storybook charm, flat cel-shaded vector feel with subtle soft highlights, isolated on a completely solid pure white (#FFFFFF) background with no ground shadow and no text.
```

---

## 2. Constructing the Zookeeper (Zero-Misalignment Single-Image Method!)

### Why a Single Image Beats 6 Separate Prompts
If you ask an AI image generator in 6 separate prompts for *"a hat"*, *"a head"*, *"a vest"*, and *"an arm"*, the proportions and angles won't line up at the shoulders and neck.

Instead, Phaser's `ZookeeperDisplay` supports **Two Drop-In Modes** (automatic detection):

### Option A (Recommended & Easiest): Single Full-Body `zookeeper.png` (`512 × 768` px)
1. Generate **one** full-body Zookeeper image using the prompt below.
2. Remove the solid white background (on macOS: open in **Preview** → **Tools → Remove Background**, or use any background remover) and resize/export to **`512 × 768` pixels** as a transparent PNG.
3. Save it at:
   ```text
   public/assets/zookeeper/zookeeper.png
   ```
4. **How Phaser reveals the 6 parts automatically**: `ZookeeperDisplay` slices that single `512 × 768` image into 6 non-overlapping rectangles (`src/game/character/zookeeperZones.ts`) so every joint aligns with **100% pixel perfection**:
   - **Miss 1 — Safari Hat**: `x: 116, y: 16, width: 280, height: 134`
   - **Miss 2 — Friendly Head**: `x: 146, y: 150, width: 220, height: 130`
   - **Miss 3 — Zookeeper Vest**: `x: 156, y: 280, width: 200, height: 220`
   - **Miss 4 — Left Arm**: `x: 16, y: 265, width: 140, height: 235`
   - **Miss 5 — Right Arm & Treat Bucket**: `x: 356, y: 265, width: 140, height: 235`
   - **Miss 6 — Safari Boots & Legs**: `x: 136, y: 500, width: 240, height: 252`

#### `512 × 768` Zookeeper Single-Sheet Zone Diagram

```text
0                        116           396                      512
+-------------------------+-------------+-------------------------+  y = 0
|                         |  [Miss 1]   |                         |
|                         | Safari Hat  |                         |
|                         | (280 x 134) |                         |  y = 150
|                         +--+-------+--+                         |
|                            |Miss 2 |                            |
|                            | Head  |                            |
|                            |(220x  |                            |
|  16         156            | 130)  |            356        496  |  y = 265 / 280
|  +-----------+-------------+-------+-------------+-----------+  |
|  | [Miss 4]  |             [Miss 3]              | [Miss 5]  |  |
|  | Left Arm  |          Zookeeper Vest           | Right Arm |  |
|  |  Waving   |         & Lagoon Teal Top         | + Bucket  |  |
|  |(140 x 235)|            (200 x 220)            |(140 x 235)|  |
|  +-----------+----------+-------------+----------+-----------+  |  y = 500
|                         |  [Miss 6]   |                         |
|                         |   Safari    |                         |
|                         |   Boots &   |                         |
|                         |    Legs     |                         |
|                         | (240 x 252) |                         |
+-------------------------+-------------+-------------------------+  y = 768
```

#### Copy-Paste Gemini Prompt for `zookeeper.png`
```text
Children's picture-book 2D game illustration, bright sunny Light Mode palette featuring vibrant Lagoon Teal (#008B99), soft Aqua (#D9F7FA), warm Strawberry Pink (#FF4D8D), and crisp Deep Teal (#003B44) clean outlines. Cheerful, wholesome 3rd-to-5th-grade storybook charm, isolated on a completely solid pure white (#FFFFFF) background with no ground shadow and no text.

Full-body front-facing friendly female or kid-friendly Zookeeper standing symmetrically in a relaxed open A-pose (arms angled slightly outward away from the torso so the arms do not overlap the vest), centered vertically with small margins at top and bottom (portrait 2:3 aspect ratio):
- Top zone: wide-brimmed warm khaki Safari Hat with a bright Strawberry Pink ribbon band
- Head zone: warm smiling face with friendly eyes and rosy cheeks
- Center torso zone: Lagoon Teal short-sleeve collared shirt under a khaki Zookeeper utility vest with a pink star badge
- Left arm zone (viewer's left): outstretched friendly waving hand wearing a light teal zoo glove, clearly separated from the torso
- Right arm zone (viewer's right): outstretched hand holding a cute small Strawberry Pink animal treat bucket, clearly separated from the torso
- Bottom zone: khaki safari shorts and sturdy deep-teal lace-up safari boots standing straight
```

### Option B (Advanced): 6 Custom Cutout Layers (`part-1.png` .. `part-6.png`)
If you ever want custom overlapping artwork for each part, export 6 transparent **`512 × 768`** PNGs from the same master canvas (keeping each part in place on the full `512 × 768` transparent frame) and drop them in:
```text
public/assets/zookeeper/part-1.png   (Safari Hat)
public/assets/zookeeper/part-2.png   (Friendly Head)
public/assets/zookeeper/part-3.png   (Zookeeper Vest)
public/assets/zookeeper/part-4.png   (Left Arm)
public/assets/zookeeper/part-5.png   (Right Arm & Treat Bucket)
public/assets/zookeeper/part-6.png   (Safari Boots & Legs)
```

---

## 3. Copy-Paste Gemini Prompts for the 8 Animal Avatars

Export each avatar as a **`256 × 256` (or `512 × 512`) square PNG** (transparent or white background) and place them in `public/assets/avatars/`:

| Animal ID | File Path | Prompt Suffix (paste right after the Master Style Prefix above) |
|---|---|---|
| `panda` | `public/assets/avatars/panda.png` | `Centered head-and-shoulders portrait of a cheerful baby Giant Panda wearing a tiny Lagoon Teal bandana with a Strawberry Pink star, big expressive eyes, square 1:1 composition.` |
| `fox` | `public/assets/avatars/fox.png` | `Centered head-and-shoulders portrait of a friendly fluffy Fox kit with bright coral-orange fur, cream cheeks, and a Lagoon Teal explorer scarf, square 1:1 composition.` |
| `penguin` | `public/assets/avatars/penguin.png` | `Centered head-and-shoulders portrait of a happy little Penguin with deep-teal feathers, snow-white belly, and a cute Strawberry Pink bow tie, square 1:1 composition.` |
| `lion` | `public/assets/avatars/lion.png` | `Centered head-and-shoulders portrait of a sunny smiling Lion cub with a fluffy golden mane and a tiny Lagoon Teal safari cap, square 1:1 composition.` |
| `koala` | `public/assets/avatars/koala.png` | `Centered head-and-shoulders portrait of a cute Koala with fluffy silver-teal ears holding a small eucalyptus leaf with a Strawberry Pink flower, square 1:1 composition.` |
| `dolphin` | `public/assets/avatars/dolphin.png` | `Centered head-and-shoulders portrait of a joyful aqua-teal Dolphin splashing a tiny Strawberry Pink heart bubble, big friendly smile, square 1:1 composition.` |
| `bunny` | `public/assets/avatars/bunny.png` | `Centered head-and-shoulders portrait of an energetic Bunny with tall ears lined in Strawberry Pink and a Lagoon Teal collar tag, square 1:1 composition.` |
| `frog` | `public/assets/avatars/frog.png` | `Centered head-and-shoulders portrait of a cheerful tree Frog with bright mint-green skin, rosy Strawberry Pink cheeks, and a tiny Lagoon Teal lily-pad hat, square 1:1 composition.` |

---

## 4. Optional Custom Background Music

The game synthesizes a cheerful marimba melody automatically via Web Audio! If you ever want to use your own `.mp3` background loop instead, drop it at:

```text
public/assets/audio/bgm.mp3
```
