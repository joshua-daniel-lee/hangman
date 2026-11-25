# Hangman

A lighthearted, bright Light Mode Hangman game built for elementary school players (3rd–5th grade vocabulary) featuring Animal Avatars, a friendly Zookeeper, upbeat Phaser audio, and both Single Player and Pass-and-Play Multiplayer modes backed by PostgreSQL.

## Gameplay & Vocabulary

**Player**:
A person who plays Hangman, identified by a case-insensitively unique display name (`1–20` letters, numbers, or spaces, auto-capitalized by the database) and a chosen Animal Avatar.
_Avoid_: User, account, profile

**Animal Avatar**:
One of the selectable zoo animal characters (`panda`, `fox`, `penguin`, `lion`, `koala`, `dolphin`, `bunny`, `frog`) representing a Player on screen and across turns.
_Avoid_: Profile picture, skin, icon

**Match**:
A complete play session started from the Start Screen—either a Single Player run or a 2-to-6-Player Pass-and-Play competition spanning three escalating difficulty rotations and crowned by Match Score.
_Avoid_: Lobby, tournament, room

**Round**:
A single secret-Word turn attempted by one active Player before reaching six missed Guesses, belonging to Difficulty Tier 1 (`5–6` letters), Tier 2 (`7–8` letters), or Tier 3 (`9–10` letters).
_Avoid_: Game, puzzle, level

**Word**:
A playable 5-to-10-letter uppercase English string (`A–Z`) at a 3rd-to-5th-grade reading level containing no spaces, numbers, or symbols, paired with a Category.
_Avoid_: Phrase, term, clue

**Category**:
A thematic grouping (such as `Animals`, `Space`, `Food`, `Nature`, `School`, or `Ocean`) displayed prominently on a front-and-center signpost banner above the Word slots during a Round.
_Avoid_: Tag, topic, genre

**Word Bank**:
The curated collection of 3rd-to-5th-grade playable Words available to be drawn for Rounds across all three difficulty tiers.
_Avoid_: Dictionary, word list, vocabulary

**Guess**:
A single `A–Z` letter submitted during an active Round, recorded as either a hit (reveals matching letters and resets consecutive misses) or a miss (adds one part to the Zookeeper and increments consecutive misses).
_Avoid_: Move, attempt, input

**Auto-Hint**:
A free helper triggered automatically when a Player makes three missed Guesses in a row (while total misses remain under six and at least two distinct letters are still hidden), revealing all positions of one unguessed letter and resetting the miss streak.
_Avoid_: Cheat, power-up, lifeline

**Zookeeper**:
The friendly six-part character (1: Safari Hat, 2: Head, 3: Vest/Torso, 4: Left Arm, 5: Right Arm, 6: Boots) assembled one part per missed Guess; when all six parts appear, the Zookeeper gently guides the mischievous animal home and the Round ends.
_Avoid_: Gallows, hangman figure, executioner, health bar

**Match Score**:
Points earned by a Player within the current Multiplayer Match (starting at `0` for every participant so newcomers compete fairly).
_Avoid_: XP, session rating

**Score**:
A Player's cumulative, never-decreasing career points persisted in PostgreSQL across all won Rounds: `(word length × 10) + (remaining spare guesses × 5) + tier bonus` (`+0` Tier 1, `+15` Tier 2, `+30` Tier 3) on a win, and `0` on a loss.
_Avoid_: High score, balance

**Scoreboard**:
The ranked summary of Players showing Match Score (during a Multiplayer Match) and career Score, won Rounds, and Rounds played.
_Avoid_: Leaderboard, rankings

## Repository Learning Artifacts

**Pseudocode**:
Standalone plain-English companion markdown files kept in the repository (`docs/pseudocode/`) to explain program and database logic outside the game UI.
_Avoid_: In-game debug panel, inline comments
