# Winter Zoo Art & 6-Part Snowman Construction Guide

All custom artwork lives in **`public/art/`** and is automatically processed at startup by `src/game/assets/ArtProcessor.ts`!

---

## 1. Active Winter Zoo Art Files (`public/art/`)

| Role | File Path | Native Size | How Phaser Uses It |
|---|---|---|---|
| **Winter Zoo Backdrop** | `public/art/Background.jpeg` | `2752 × 1536` | Full `16:9` widescreen Winter Zoo backdrop across all 5 Phaser scenes with gentle falling snow particles |
| **6-Part Snowman** | `public/art/Snowman.jpeg` | `1696 × 2528` | Exterior white background removed via 4-corner flood-fill (preserving interior white snow highlights), then sliced seamlessly into 6 ground-up parts |
| **Panda Avatar** | `public/art/Panda.jpeg` | `2048 × 2048` | Cutout portrait for `panda` |
| **Penguin Avatar** | `public/art/Penguin.jpeg` | `2048 × 2048` | Cutout portrait for `penguin` |
| **Tiger Avatar** | `public/art/Tiger.jpeg` | `2048 × 2048` | Cutout portrait for `tiger` |
| **Otter Avatar** | `public/art/Otter.jpeg` | `2048 × 2048` | Cutout portrait for `otter` |
| **Capybara Avatar** | `public/art/Capybara.jpeg` | `2048 × 2048` | Cutout portrait for `capybara` |
| **Sloth Avatar** | `public/art/Sloth.jpeg` | `2048 × 2048` | Cutout portrait for `sloth` |
| **Giraffe Avatar** | `public/art/Giraffe.jpeg` | `2048 × 2048` | Cutout portrait for `giraffe` |
| **Elephant Avatar** | `public/art/Elephant.jpeg` | `2048 × 2048` | Cutout portrait for `elephant` |
| **Winter Owl Avatar** | `public/art/Owl.jpeg` | `2048 × 2048` | Cutout portrait for `owl` (with built-in SVG/vector fallback if absent) |

---

## 2. How `Snowman.jpeg` Is Sliced into 6 Seamless Ground-Up Parts

Because `Snowman.jpeg` has a closed dark-teal outline (`#0B4650`) on a pure white (`#FFFFFF`) background:
1. **Corner Flood-Fill Cutout**: `createTransparentCutoutCanvas` starts at the 4 outer borders and removes only exterior white pixels, keeping 100% of the Snowman's interior white snow highlights opaque.
2. **Ground-Up 6-Part Seam Partition (`classifySnowmanPart`)**: Every opaque pixel is assigned to **one** anatomical part so the Snowman stacks naturally from the snowy ground up with zero seams:

```text
+---------------------------------------------------+  ny = 0.00
|                  [Part 4: Hat]                    |
|        Teal & Strawberry Pink Pom-Pom Beanie      |
+---------------+-------------------+---------------+  ny ≈ 0.26..0.30 (curved brim)
| [Part 5]      |   [Part 3: Head]  |      [Part 6] |
| Left Twig Arm |  Smiling Carrot   | Right Twig Arm|
| & Aqua Mitten |     Nose Head     | & Aqua Mitten |
|               +-------------------+               |  ny ≈ 0.41..0.42 (chin/scarf)
|               |  [Part 2: Torso]  |               |
+---------------+  Middle Snowball  +---------------+  ny = 0.498
                |  & Striped Scarf  |
                +-------------------+                  ny ≈ 0.63..0.66 (curved waist)
                |  [Part 1: Base]   |
                |  Bottom Snowball  |
                +-------------------+                  ny = 1.00
```

---

## 3. Optional Custom Background Music

The game synthesizes a cheerful marimba melody automatically via Web Audio! If you ever want to use your own `.mp3` background loop instead, drop it at:

```text
public/assets/audio/bgm.mp3
```
