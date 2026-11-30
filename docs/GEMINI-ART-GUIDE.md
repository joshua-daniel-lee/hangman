# Art Pipeline, 6-Part Snowman, & 24 Badges Guide

All game artwork lives in **`public/art/`** organized into three lowercase subdirectories (`stage/`, `avatars/`, and `badges/`) and is pre-processed offline by **`npm run art:clean`** (`scripts/clean-art.ts`).

---

## 1. Clean Asset Layout (`public/art/`)

| Directory | Files | Format & Size | How the Game Uses It |
|---|---|---|---|
| `public/art/stage/` | `background.webp`, `snowman.webp` | `1920 × 1056` WebP + `540 × 805` lossless alpha WebP | Widescreen Winter Zoo backdrop + pre-cutout Snowman sliced into 6 seamless ground-up parts by `ArtProcessor.ts` |
| `public/art/avatars/` | `panda.webp`, `penguin.webp`, `tiger.webp`, `otter.webp`, `capybara.webp`, `sloth.webp`, `giraffe.webp`, `elephant.webp`, `owl.webp` | `320 × 320` transparent WebP | Pre-cutout portraits rendered across both HTML medallions and Phaser stage scenes |
| `public/art/badges/` | `christmas-01-partridge.webp` … `christmas-12-drummers-drumming.webp` + `god-zeus.webp` … `god-dionysus.webp` | `320 × 320` transparent WebP | 24 collectible Game Badges (12 Days of Christmas + 12 Greek Gods) |

---

## 2. Running `npm run art:clean`

Whenever you drop new or replacement artwork in:
- **Full `4 × 3` badge sheets**: Drop `public/art/12daysbadges.jpeg` and/or `public/art/greekbadges.jpeg` (`2400 × 1792`, 4 columns × 3 rows).
- **Individual replacement badges**: Drop `<badge-slug>.jpeg` or `<badge-slug>.png` directly into `public/art/badges/`.
- **Stage or Avatar updates**: Drop `Background.jpeg`, `Snowman.jpeg`, or `<Animal>.jpeg` into `public/art/`.

Then run:

```bash
npm run art:clean
```

`scripts/clean-art.ts` removes `.DS_Store` files, strips exterior white backgrounds via a 4-border flood-fill (keeping interior whites 100% opaque), centers each cutout at Retina resolution, and writes clean `.webp` assets.

### Canonical 24 Badge Filenames (`public/art/badges/`)

**12 Days of Christmas**
1. `christmas-01-partridge.webp`
2. `christmas-02-turtle-doves.webp`
3. `christmas-03-french-hens.webp`
4. `christmas-04-calling-birds.webp`
5. `christmas-05-golden-rings.webp`
6. `christmas-06-geese-a-laying.webp`
7. `christmas-07-swans-a-swimming.webp`
8. `christmas-08-maids-a-milking.webp`
9. `christmas-09-ladies-dancing.webp`
10. `christmas-10-lords-a-leaping.webp`
11. `christmas-11-pipers-piping.webp`
12. `christmas-12-drummers-drumming.webp`

**12 Greek Gods**
1. `god-zeus.webp`
2. `god-hera.webp`
3. `god-poseidon.webp`
4. `god-demeter.webp`
5. `god-athena.webp`
6. `god-apollo.webp`
7. `god-artemis.webp`
8. `god-ares.webp`
9. `god-aphrodite.webp`
10. `god-hephaestus.webp`
11. `god-hermes.webp`
12. `god-dionysus.webp`

---

## 3. How `snowman.webp` Is Sliced into 6 Seamless Ground-Up Parts

`ArtProcessor.ts` assigns every opaque pixel of `public/art/stage/snowman.webp` to one anatomical part (`1..6`) so the Snowman stacks from the ground up with zero seams:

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
