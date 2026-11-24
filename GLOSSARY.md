# Hangman

An educational Hangman game built for fourth graders to play vocabulary rounds while learning how real code (via paired Pseudocode) and relational databases work.

## Gameplay & Vocabulary

**Player**:
A person who plays Hangman, identified by a case-insensitively unique display name (`1–20` letters, numbers, or spaces).
_Avoid_: User, account, profile

**Scoreboard**:
The summary of all Players ranked by cumulative Score, alongside total won Rounds and Rounds played.
_Avoid_: Leaderboard, high-score table, rankings

**Word**:
A playable 5-to-10-letter uppercase English string (`A–Z`) with no spaces, numbers, or symbols, paired with a Category.
_Avoid_: Phrase, puzzle, term

**Category**:
A kid-friendly thematic label (such as `Animals` or `Space`) attached to each Word and displayed as context during a Round.
_Avoid_: Tag, topic, genre

**Word Bank**:
The curated collection of playable Words available to be drawn for Rounds.
_Avoid_: Dictionary, word list, vocabulary

**Round**:
A single attempt by a Player to uncover one secret Word before reaching six missed Guesses.
_Avoid_: Game, match, session, turn

**Guess**:
A single `A–Z` letter submitted during an active Round, recorded as either a hit (reveals matching letters) or a miss (adds one part to the Gallows).
_Avoid_: Move, attempt, input

**Gallows**:
The six-part stick figure (head, body, left arm, right arm, left leg, right leg) drawn one part per missed Guess during a Round.
_Avoid_: Health bar, lives, avatar

**Score**:
A Player's cumulative, never-decreasing points earned from won Rounds: `(word length × 10) + (remaining spare guesses × 5)` on a win, and `0` on a loss.
_Avoid_: XP, rating, high score

## Learning Surfaces

**Pseudocode**:
A plain-English, fourth-grade-friendly recipe paired one-to-one with actual program logic and highlighted as actions occur.
_Avoid_: Spec, inline comments, documentation

**Database X-Ray**:
The live in-app learning feed that shows each database change in plain English alongside the exact query that ran.
_Avoid_: Audit log, debug console, query inspector
