# Aella & Meara Build a Snowman — Domain Glossary

A lighthearted, bright Light Mode word-building game built for elementary school players (3rd–5th grade vocabulary) featuring 9 custom Animal Avatars, a friendly 6-part Snowman, 24 collectible Game Badges (*12 Days of Christmas* + *12 Greek Gods*), upbeat Phaser audio, Single Player and Pass-and-Play Multiplayer modes, and Household-isolated Supabase Auth & PostgreSQL.

## Gameplay & Vocabulary

**Household**:
An authenticated Supabase family session (Email/Password or Magic Link) or upgradable Anonymous Guest session (`user_id`) that owns an isolated roster of **Players**, active **Matches**, **Rounds**, earned **Badges**, and private custom **Words**.
_Avoid_: Tenant, workspace, org

**Player**:
A person who plays **Aella & Meara Build a Snowman** within a **Household**, identified by a case-insensitively unique display name per **Household** (`1–20` letters, numbers, or spaces, auto-capitalized by the database), a chosen **Animal Avatar**, and an optional **Pinned Badge**.
_Avoid_: User, account, profile

**Animal Avatar**:
One of the nine selectable Winter Zoo animal characters (`panda`, `penguin`, `tiger`, `otter`, `capybara`, `sloth`, `giraffe`, `elephant`, `owl`) representing a **Player** on screen and across turns, swappable anytime without resetting career **Score**, **Match Score**, or earned **Badges**.
_Avoid_: Profile picture, skin, icon

**Badge**:
One of the 24 collectible achievements unlocked permanently by a **Player**—12 sequential career-win milestones (*12 Days of Christmas*, Career Wins `1–12`) and 12 thematic skill/category feats (*12 Greek Gods*: `Zeus`, `Hera`, `Poseidon`, `Demeter`, `Athena`, `Apollo`, `Artemis`, `Ares`, `Aphrodite`, `Hephaestus`, `Hermes`, and `Dionysus`).
_Avoid_: Sticker, ribbon, medal

**Trophy Case**:
The per-**Player** two-tab modal gallery (*12 Days of Christmas* and *12 Greek Gods*) displaying earned **Badges** in full color alongside locked silhouettes with kid-friendly hints and a **Household** **Player** switcher bar.
_Avoid_: Inventory, locker

**Pinned Badge**:
The single earned **Badge** a **Player** chooses in the **Trophy Case** to showcase beside their **Animal Avatar** and name across the top bar, Turn Handoff screen, and **Scoreboard**.
_Avoid_: Equipped item, flair

**Match**:
A complete play session started from the Start Screen—either a Single Player run or a 2-to-6-Player Pass-and-Play competition played on a chosen difficulty plan (`Low`, `Medium`, `Hard`, or `Escalating`) and summarized on the Game Over & **Scoreboard** view.
_Avoid_: Lobby, tournament, room

**Round**:
A single secret-**Word** turn attempted by one active **Player** before reaching six missed **Guesses**, belonging to Low / Tier 1 (`5–6` letters), Medium / Tier 2 (`7–8` letters), or Hard / Tier 3 (`9–10` letters).
_Avoid_: Game, puzzle, level

**Word**:
A playable 5-to-10-letter uppercase English string (`A–Z`) at a 3rd-to-5th-grade reading level containing no spaces, numbers, or symbols, paired with a **Category**.
_Avoid_: Phrase, term, clue

**Category**:
A thematic grouping (`Animals`, `Space`, `Food`, `Nature`, `School`, `Ocean`, `Winter`, `Mythology`, or custom **Household** categories) displayed prominently on a front-and-center signpost banner above the **Word** slots during a **Round**.
_Avoid_: Tag, topic, genre

**Word Bank**:
The curated collection of 128 shared 3rd-to-5th-grade starter **Words** (`user_id IS NULL`) combined with a **Household**'s private custom **Words** (`user_id = Household`).
_Avoid_: Dictionary, word list, vocabulary

**Guess**:
A single `A–Z` letter submitted during an active **Round**, recorded as either a hit (reveals matching letters and builds more of the **Snowman** without resetting the **Auto-Hint** wrong-guess counter) or a miss (uses one of the six allowed chances and increments the **Auto-Hint** wrong-guess counter).
_Avoid_: Move, attempt, input

**Auto-Hint**:
A free helper triggered automatically whenever a **Player** accumulates three missed **Guesses** since the start of the **Round** or since a previous **Auto-Hint** (without resetting on correct **Guesses**, while total misses remain under six and at least two distinct letters are still hidden), revealing all positions of one unguessed letter, advancing the **Snowman** build, and resetting the hint counter to `0`.
_Avoid_: Cheat, power-up, lifeline

**Snowman**:
The friendly six-part character (`1`: Bottom Snowball, `2`: Middle Snowball & Scarf, `3`: Smiling Head, `4`: Winter Beanie Hat, `5`: Left Mitten Arm, `6`: Right Mitten Arm) built progressively from the ground up by **correct letter Guesses** on the Winter Zoo stage; uncovering every letter of the **Word** completes all six parts of the **Snowman**!
_Avoid_: Gallows, hangman figure, executioner, health bar

**Match Score**:
Points earned by a **Player** within the current Multiplayer **Match** (starting at `0` for every participant so newcomers compete fairly).
_Avoid_: XP, session rating

**Score**:
A **Player**'s cumulative, never-decreasing career points persisted in PostgreSQL across all won **Rounds**: `(word length × 10) + (remaining spare guesses × 5) + tier bonus` (`+0` Tier 1, `+15` Tier 2, `+30` Tier 3) on a win, and `0` on a loss.
_Avoid_: High score, balance

**Scoreboard**:
The ranked summary of a **Household**'s **Players** showing **Match Score** (during a Multiplayer **Match**), career **Score**, won **Rounds**, and earned **Badges**.
_Avoid_: Leaderboard, rankings

## Repository Learning Artifacts

**Pseudocode**:
Standalone plain-English companion markdown files kept in the repository (`docs/pseudocode/`) to explain program and database logic outside the game UI.
_Avoid_: In-game debug panel, inline comments
