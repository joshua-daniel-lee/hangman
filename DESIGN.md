# Design System — Deep Teal & Strawberry Pink (MongoDB-Inspired Structure)

## Overview

Adapted from MongoDB's dual-mode visual architecture, this system pairs **deep Teal hero bands** (`{colors.brand-teal-deep}`) and **vibrant Strawberry Pink CTA pills** (`{colors.brand-pink}`) with stark white documentation and gameplay cards (`{colors.canvas}`). Embedded terminal-aesthetic code mockup cards sit on the dark teal hero band and break out into crisp white feature cards below. Featured items (like the active Player or #1 Scoreboard spot) highlight with a soft strawberry-blush background (`{colors.surface-feature}`) and a bright strawberry-pink border, while Word Category tags provide structured accent color.

The system uses **Euclid Circular A** (backed by **Plus Jakarta Sans**) as its geometric sans-serif display/UI face, paired with **Source Code Pro** for Pseudocode and SQL surfaces. Cards use `{rounded.lg}` (`12px`) corners; buttons use `{rounded.full}` pills universally.

**Key Characteristics:**
- Deep Teal hero bands (`{colors.brand-teal-deep}`) with bright Strawberry Pink (`{colors.brand-pink}`) pill CTAs
- Stark white surfaces (`{colors.canvas}`) with colored category tags for Word Categories
- Euclid Circular A / Plus Jakarta Sans across UI surfaces; Source Code Pro for Pseudocode & SQL
- Pill-shaped buttons (`{rounded.full}`) and `12px`-rounded cards (`{rounded.lg}`)
- Soft strawberry-blush + strawberry-pink border highlight (`pricing-card-featured`) for featured Player/Scoreboard cards
- Dark teal terminal-aesthetic `code-mockup-card` surfaces for Pseudocode and Database X-Ray

## Colors

### Brand & Accent (Deep Teal & Strawberry Pink)
- **Strawberry Pink** (`{colors.brand-pink}`): Primary pill-CTA and featured highlight color (`#FF4D8D`)
- **Primary Pressed** (`{colors.primary-pressed}`): Pressed state for primary strawberry CTA (`#D82B6C`)
- **On Primary** (`{colors.on-primary}`): High-contrast deep teal/white text on strawberry pink (`#001E2B` or `#FFFFFF`)
- **Strawberry Dark** (`{colors.brand-pink-dark}`): Inline links, focus rings, active tab accents (`#C21E5C`)
- **Strawberry Soft** (`{colors.brand-pink-soft}`): Pale blush tint for featured badges and highlights (`#FFF0F5`)
- **Brand Teal Deep** (`{colors.brand-teal-deep}`): Deep navy-teal for hero bands, footer, and dark banners (`#001E2B`)
- **Brand Teal** (`{colors.brand-teal}`): Rich mid-spectrum teal for correct letter pills & positive states (`#006874`)
- **Brand Teal Mid** (`{colors.brand-teal-mid}`): Lighter teal for hero platform cards (`#004D5A`)
- **Brand Teal Soft** (`{colors.brand-teal-soft}`): Pale aqua-mint tint for correct letter hits & win badges (`#E0F7FA`)

### Category Accent (Word Category Tags)
- **Accent Purple** (`{colors.accent-purple}`): Category tag variant (`#6E2CF2`)
- **Accent Orange** (`{colors.accent-orange}`): Category tag variant (`#E05D10`)
- **Accent Berry** (`{colors.accent-pink}`): Category tag variant (`#D82B6C`)
- **Accent Blue** (`{colors.accent-blue}`): Category tag variant (`#0284C7`)
- **Accent Teal** (`{colors.accent-teal}`): Category tag variant (`#00796B`)

### Surface
- **Canvas White** (`{colors.canvas}`): Page background and primary card surface (`#FFFFFF`)
- **Canvas Dark** (`{colors.canvas-dark}`): Code-block backgrounds, dark mockup canvas (`#001E2B` / `#0A2634`)
- **Surface** (`{colors.surface}`): Subtle section backgrounds (`#F9FBFA`)
- **Surface Soft** (`{colors.surface-soft}`): Quieter section divisions (`#F1F5F4`)
- **Surface Feature** (`{colors.surface-feature}`): Pale strawberry blush for featured cards (`#FFF0F5`)
- **Hairline** (`{colors.hairline}`): 1px borders and primary dividers (`#E8EDEB`)
- **Hairline Soft** (`{colors.hairline-soft}`): Quieter dividers (`#F1F5F4`)
- **Hairline Strong** (`{colors.hairline-strong}`): Stronger 1px border for inputs and secondary buttons (`#889397`)
- **Hairline Dark** (`{colors.hairline-dark}`): Border on dark teal surfaces (`#3D4F58`)

### Text
- **Ink** (`{colors.ink}`): Primary headlines, body text, and Gallows linework (`#001E2B`)
- **Charcoal** (`{colors.charcoal}`): Body emphasis (`#1C2D38`)
- **Slate** (`{colors.slate}`): Secondary text (`#3D4F58`)
- **Steel** (`{colors.steel}`): Tertiary text, captions (`#5C6C75`)
- **Stone** (`{colors.stone}`): Muted labels (`#889397`)
- **Muted** (`{colors.muted}`): Disabled, missed letters, placeholders (`#B8C4C2`)
- **On Dark** (`{colors.on-dark}`): White text on dark teal surfaces (`#FFFFFF`)
- **On Dark Muted** (`{colors.on-dark-muted}`): Reduced-opacity white (`#C1C7C6`)

### Semantic
- **Warning Background** (`{colors.semantic-warning-bg}`): Pale yellow callout bg (`#FEF7DB`)
- **Warning Text** (`{colors.semantic-warning-text}`): Warning state copy color (`#944F01`)

## Typography

### Font Family
- **Primary Sans**: `'Euclid Circular A', 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`
- **Code Monospace**: `'Source Code Pro', 'SF Mono', Menlo, Consolas, monospace`

### Hierarchy

| Token | Size | Weight | Line Height | Letter Spacing | Use |
|---|---|---|---|---|---|
| `{typography.hero-display}` | 72px | 500 | 1.10 | -1.5px | Hero display |
| `{typography.display-lg}` | 56px | 500 | 1.15 | -1px | Major section openers |
| `{typography.heading-1}` | 48px | 500 | 1.20 | -0.5px | Page-level headlines |
| `{typography.heading-2}` | 36px | 500 | 1.25 | -0.5px | Subsection headlines |
| `{typography.heading-3}` | 28px | 500 | 1.30 | 0 | Card titles |
| `{typography.heading-4}` | 22px | 500 | 1.35 | 0 | Feature tile titles |
| `{typography.heading-5}` | 18px | 600 | 1.40 | 0 | Smaller card titles |
| `{typography.subtitle}` | 18px | 400 | 1.50 | 0 | Hero subtitle, lead body |
| `{typography.body-md}` | 16px | 400 | 1.55 | 0 | Primary body text |
| `{typography.body-sm}` | 14px | 400 | 1.50 | 0 | Secondary body, table cells |
| `{typography.body-sm-medium}` | 14px | 500 | 1.50 | 0 | Active sidebar, button labels |
| `{typography.caption-bold}` | 13px | 600 | 1.40 | 0 | Badge labels |
| `{typography.micro-uppercase}` | 11px | 600 | 1.40 | 1px | Section eyebrows, Word Category tags |
| `{typography.button-md}` | 14px | 600 | 1.30 | 0 | Pill button labels |
| `{typography.code-md}` | 14px | 400 | 1.55 | 0 | Pseudocode & SQL code mockups |

## Layout, Elevation, & Shapes

- **Spacing**: 4px base unit (`4px`, `8px`, `12px`, `16px`, `24px`, `32px`, `40px`, `64px`, `96px`, `120px`); `1280px` max container width with `32px` gutters.
- **Elevation**:
  - Level 0: flat `1px solid {colors.hairline}`
  - Level 1: `rgba(0, 30, 43, 0.04) 0px 1px 2px 0px`
  - Level 2: `rgba(0, 30, 43, 0.08) 0px 4px 12px 0px`
  - Level 3: `rgba(0, 30, 43, 0.12) 0px 12px 24px -4px` (Phaser stage & code mockups over teal hero)
  - Level 4: `rgba(0, 30, 43, 0.16) 0px 16px 48px -8px` (Modals)
- **Border Radius**: `{rounded.xs}` `4px` (Category tags), `{rounded.sm}` `6px` (code chips), `{rounded.md}` `8px` (inputs, code blocks), `{rounded.lg}` `12px` (cards, Phaser stage), `{rounded.xl}` `16px`, `{rounded.full}` `9999px` (all buttons, status badges, `A–Z` letter pills).

## Components

> Per the no-hover policy, hover states are NOT documented. Default and pressed/active states only.

- **Buttons**: Pill-shaped (`{rounded.full}`) everywhere. `button-primary` & `button-on-dark` use `{colors.brand-pink}` (`#FF4D8D`), pressed `{colors.primary-pressed}` (`#D82B6C`). `button-secondary` uses `1px solid {colors.hairline-strong}`; `button-secondary-on-dark` uses `1px solid {colors.hairline-dark}` with `{colors.on-dark}` text.
- **Cards**: `card-base` / `card-feature` (`#FFFFFF`, `12px` radius, `1px solid {colors.hairline}`); `pricing-card-featured` (`#FFF0F5` blush surface + `2px solid #FF4D8D` strawberry border); `code-mockup-card` (`#001E2B` / `#0A2634` dark teal terminal surface with `Source Code Pro`).
- **Inputs & Tabs**: `text-input` (`44px` height, `8px` radius, `2px solid {colors.brand-pink-dark}` when focused); `pill-tab` (`{rounded.full}`, active fill `{colors.ink}` with white text) and `segmented-tab` (`2px` bottom border in `{colors.brand-pink-dark}`).

## Do's and Don'ts

- **Do**: Pair deep Teal hero bands (`#001E2B`) with Strawberry Pink (`#FF4D8D`) pill CTAs; use `{rounded.full}` on every button and `12px` corners on every card; reserve saturated non-brand accents strictly for Word Category tags; use `code-mockup-card` for Pseudocode and Database X-Ray SQL.
- **Don't**: Don't use bright Strawberry Pink for long body text or large full-page backgrounds; don't soften pill buttons into rectangles; don't rely on hover states; don't use Source Code Pro for prose.
