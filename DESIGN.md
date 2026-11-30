# Design System — Bright Light Mode: Lagoon Teal & Strawberry Pink

## Overview

A cheerful, sunlit **Light Mode** visual identity crafted for a proper 2D Phaser game. Crisp white and airy aqua-tint surfaces (`{colors.canvas}`, `{colors.surface-aqua}`) let two vibrant signature colors sing: **Lagoon Teal** (`{colors.brand-teal}`) and **Strawberry Pink** (`{colors.brand-pink}`). Dark navy/black blocks and developer code mockups are completely absent—every surface, banner, button, and Phaser card feels bright, playful, and unmistakable.

The system retains **Euclid Circular A** (backed by **Plus Jakarta Sans**) as its friendly geometric display and UI typeface, `12px`–`16px` rounded cards (`{rounded.lg}`, `{rounded.xl}`), and signature `{rounded.full}` pill buttons everywhere.

**Key Characteristics:**
- 100% **Light Mode**—sunlit white (`#FFFFFF`), soft aqua sky (`#F2FBFB`), and strawberry blush (`#FFF0F6`) backgrounds with zero dark blocks
- Bold **Lagoon Teal** (`#008B99`) + **Strawberry Pink** (`#FF4D8D`) dual-accent interplay across banners, buttons, particles, and avatars
- Prominent front-and-center **Category Signpost Banner** (`24px–28px` display badge with icon) above secret Word slots
- Pill-shaped buttons (`{rounded.full}`) with tactile pressed bounce states and crisp `2px` outlines
- Pure game presentation—no SQL, code blocks, or developer chrome anywhere in the UI

## Colors

### Brand Dual-Lead (Teal & Strawberry Pink)
- **Strawberry Pink** (`{colors.brand-pink}`): Primary CTA pills, celebration confetti, Multiplayer active-turn accents (`#FF4D8D`)
- **Strawberry Pressed** (`{colors.primary-pressed}`): Tactile pressed state & active borders (`#D82B6C`)
- **Strawberry Deep** (`{colors.brand-pink-dark}`): High-contrast pink label/accent ink (`#B81D58`)
- **Strawberry Blush** (`{colors.brand-pink-soft}`): Soft pink card/banner fill (`#FFF0F6`)
- **Lagoon Teal** (`{colors.brand-teal}`): Co-lead brand color for headers, Category signpost banners, hit letter pills, and Single Player accents (`#008B99`)
- **Teal Bright** (`{colors.brand-teal-bright}`): Energetic aqua highlight & particle sparkles (`#00B4C5`)
- **Teal Pressed** (`{colors.teal-pressed}`): Pressed state for teal buttons (`#006B76`)
- **Teal Mist** (`{colors.brand-teal-soft}`): Soft aqua tint for hit tiles, badges, and stage backdrops (`#D9F7FA`)

### Light Surfaces & Borders
- **Sky Aqua Canvas** (`{colors.surface-aqua}`): Page & Phaser sky background (`#F2FBFB`)
- **Canvas White** (`{colors.canvas}`): Primary game stage, modal, and card surface (`#FFFFFF`)
- **Surface Blush** (`{colors.surface-feature}`): Featured leader / active-turn card tint (`#FFF0F6`)
- **Sunny Hint Cream** (`{colors.semantic-hint-bg}`): Warm golden-cream highlight for Auto-Hint reveals (`#FFF8DB`)
- **Hairline Teal** (`{colors.hairline}`): Crisp light-teal card border (`#CBE8EC`)
- **Border Teal Strong** (`{colors.hairline-strong}`): Tactile `2px` outline on game cards and inputs (`#67B7C1`)

### Text & Linework (Light-Mode Ink)
- **Deep Teal Ink** (`{colors.ink}`): Primary headlines, Word slot letters, and Zookeeper linework (`#003B44`)
- **Teal Slate** (`{colors.slate}`): Secondary labels and helper copy (`#2B636B`)
- **Muted Aqua Gray** (`{colors.muted}`): Disabled / missed letter pills (`#9BBAC0`)
- **On Brand** (`{colors.on-brand}`): Crisp white or deep-teal text on saturated pills (`#FFFFFF` / `#003B44`)

## Typography

### Font Family
- **Primary Game & UI Sans**: `'Euclid Circular A', 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`
- **Handwritten Title Pun Accent**: `'Caveat', 'Bradley Hand', 'Segoe Print', cursive` (used strictly for the tilted handwritten `"Snow"` written above crossed-out `"Hang"` in the **Aella & Meara Build a Snowman** brand lockup)

### Hierarchy

| Token | Size | Weight | Line Height | Use |
|---|---|---|---|---|
| `{typography.game-title}` | 52px | 700 | 1.10 | Start Screen game logo |
| `{typography.category-banner}` | 26px | 700 | 1.20 | Front-and-center Category signpost |
| `{typography.turn-banner}` | 24px | 700 | 1.25 | Multiplayer turn handoff & Round header |
| `{typography.heading-card}` | 22px | 600 | 1.30 | Lobby & modal headings |
| `{typography.word-slot}` | 30px | 700 | 1.00 | Secret Word letter tiles |
| `{typography.body-md}` | 16px | 500 | 1.50 | Game prompts & Zookeeper speech bubbles |
| `{typography.button-lg}` | 16px | 700 | 1.25 | Start Screen mode pills |
| `{typography.button-md}` | 14px | 700 | 1.25 | Action & letter pills |

## Layout, Elevation, & Shapes

- **Spacing**: `4px` base unit (`8px`, `12px`, `16px`, `24px`, `32px`); centered responsive game frame (`max-width: 1080px`).
- **Light-Mode Elevation**:
  - Soft teal-tinted drop shadows (`rgba(0, 89, 102, 0.10) 0px 8px 24px -4px`) and playful `0px 3px 0px` bottom pill edges for tactile arcade buttons.
- **Border Radius**:
  - `{rounded.md}` `10px`: Secret Word letter tiles, form inputs
  - `{rounded.lg}` `16px`: Game cards, Lobby panels, Scoreboard
  - `{rounded.xl}` `24px`: Main Phaser game stage & modals
  - `{rounded.full}` `9999px`: All buttons, Category signpost banner, status pills, `A–Z` letter keys, Avatar medallions

## Do's and Don'ts

- **Do**: Keep every screen bright, airy, and unmistakably **Teal & Strawberry Pink**; make the **Category** banner big and obvious with an icon; use `{rounded.full}` pills for all buttons and `A–Z` keys; give every interaction juicy Phaser visual/audio feedback.
- **Don't**: Don't render raw code, SQL queries, table names, or dark navy/black terminal panels anywhere in the UI; don't rely on hover-only states.
