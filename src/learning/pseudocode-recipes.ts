export type PseudocodeRecipeId =
  | "select-or-create-player"
  | "pick-unplayed-secret-word"
  | "check-letter-guess"
  | "draw-stick-figure-gallows"
  | "calculate-score-finish-round"
  | "add-word-to-bank";

export interface PseudocodeRecipe {
  id: PseudocodeRecipeId;
  stepNumber: number;
  shortLabel: string;
  title: string;
  kidSummary: string;
  companionFilePath: string;
  sourceModuleHint: string;
  pseudocode: string;
  realCode: string;
}

export const PSEUDOCODE_RECIPES: PseudocodeRecipe[] = [
  {
    id: "select-or-create-player",
    stepNumber: 1,
    shortLabel: "1. Pick Player",
    title: "Recipe 1: Select or Create a Player",
    kidSummary:
      "How the game finds your name in PostgreSQL (even if you type lowercase!) or creates a brand-new row in the players table.",
    companionFilePath: "docs/pseudocode/01-select-or-create-player.pseudo.md",
    sourceModuleHint: "src/server/players.ts",
    pseudocode: `WHEN someone types a Player name:
  1. Trim extra spaces off the ends of the name.
  2. IF the name is blank, longer than 20 characters, or has symbols:
       STOP and show a friendly tip explaining the rule.
  3. Ask the database's "players" table:
       "Do you already have a row where LOWER(name) matches LOWER(typedName)?"
  4. IF a matching row is found:
       Keep their original name, Score, and Wins!
     OTHERWISE:
       INSERT a new Player row starting at 0 Score and 0 Wins.
  5. Check if this Player has an unfinished Round waiting to resume.
  6. Sort all Players from highest Score to lowest for the Scoreboard.`,
    realCode: `const existing = await pool.query(
  \`SELECT id, name, score, wins, rounds_played
   FROM players
   WHERE LOWER(name) = LOWER($1)
   LIMIT 1\`,
  [name]
);

if (existing.rows.length === 0) {
  await pool.query(
    \`INSERT INTO players (name) VALUES ($1)\`,
    [name]
  );
}`,
  },
  {
    id: "pick-unplayed-secret-word",
    stepNumber: 2,
    shortLabel: "2. Secret Word",
    title: "Recipe 2: Pick an Unplayed Secret Word",
    kidSummary:
      "How PostgreSQL chooses a 5-to-10-letter Word you haven't played yet—and keeps the letters hidden so nobody can peek!",
    companionFilePath: "docs/pseudocode/02-pick-unplayed-secret-word.pseudo.md",
    sourceModuleHint: "src/server/rounds.ts",
    pseudocode: `WHEN a Player starts a Round:
  1. First check the "rounds" table for a Round with status = 'in_progress'.
     IF one exists, resume that Round right where the Player left off!
  2. OTHERWISE ask the "words" table for 1 random Word
     that does NOT appear in any of this Player's past "rounds".
  3. IF the Player has already played EVERY Word in the Word Bank:
       Wrap around and pick 1 random Word from the whole "words" table.
  4. INSERT a new row into "rounds" with:
       - player_id (who is playing)
       - word_id (which secret Word row was chosen)
       - status = 'in_progress' and wrong_guesses = 0
  5. Send ONLY the Category and blank slots [null, null, ...] to the browser
     so the secret Word stays hidden!`,
    realCode: `SELECT w.id, w.word, w.category, w.letter_count
FROM words w
WHERE NOT EXISTS (
  SELECT 1 FROM rounds r
  WHERE r.player_id = $1 AND r.word_id = w.id
)
ORDER BY RANDOM()
LIMIT 1;

INSERT INTO rounds (player_id, word_id, status, wrong_guesses, points_earned)
VALUES ($1, $2, 'in_progress', 0, 0);`,
  },
  {
    id: "check-letter-guess",
    stepNumber: 3,
    shortLabel: "3. Check Guess",
    title: "Recipe 3: Check a Letter Guess",
    kidSummary:
      "What happens inside a database transaction each time you click an A–Z pill or press a letter key.",
    companionFilePath: "docs/pseudocode/03-check-letter-guess.pseudo.md",
    sourceModuleHint: "src/server/rounds.ts",
    pseudocode: `WHEN a Player guesses a letter (A to Z):
  1. Convert the letter to UPPERCASE.
  2. Look up all previous Guesses for this Round in the "guesses" table.
  3. IF this letter was ALREADY guessed:
       Shake the letter pill gently and do NOT count a miss!
  4. Check if the secret Word contains the guessed letter:
       - IF YES: is_correct = true  (it's a HIT!)
       - IF NO:  is_correct = false (it's a MISS!)
  5. INSERT a new row into the "guesses" table with:
       (round_id, letter, is_correct)
  6. Reveal every slot in the Word that matches any correct letter so far.`,
    realCode: `const isCorrect = secretWord.includes(letter);

await client.query(
  \`INSERT INTO guesses (round_id, letter, is_correct)
   VALUES ($1, $2, $3)\`,
  [roundId, letter, isCorrect]
);

const maskedLetters = [...secretWord].map((ch) =>
  correctLetters.has(ch) ? ch : null
);`,
  },
  {
    id: "draw-stick-figure-gallows",
    stepNumber: 4,
    shortLabel: "4. Gallows",
    title: "Recipe 4: Draw the Stick Figure on the Gallows",
    kidSummary:
      "How Phaser 3 draws one stick-figure body part at a time for each missed Guess (up to 6 chances).",
    companionFilePath: "docs/pseudocode/04-draw-stick-figure-gallows.pseudo.md",
    sourceModuleHint: "src/game/character/StickFigureDisplay.ts",
    pseudocode: `WHEN wrong_guesses changes on the Phaser stage:
  1. Always draw the wooden Gallows stand first (even at 0 misses).
  2. Check how many missed Guesses the Round has:
       - IF misses >= 1: draw the Head + friendly face
       - IF misses >= 2: draw the Body (torso line)
       - IF misses >= 3: draw the Left Arm
       - IF misses >= 4: draw the Right Arm
       - IF misses >= 5: draw the Left Leg
       - IF misses >= 6: draw the Right Leg + silly dizzy wobble!
  3. Because drawing lives behind the CharacterDisplay interface,
     we can swap this stick figure for a custom character sprite later!`,
    realCode: `if (this.currentCount >= 1) this.drawHead(g, cx, headY);
if (this.currentCount >= 2) this.drawLine(g, cx, -39, cx, 24);
if (this.currentCount >= 3) this.drawLine(g, cx, -22, cx - 28, 6);
if (this.currentCount >= 4) this.drawLine(g, cx, -22, cx + 28, 6);
if (this.currentCount >= 5) this.drawLine(g, cx, 24, cx - 24, 72);
if (this.currentCount >= 6) this.drawLine(g, cx, 24, cx + 24, 72);`,
  },
  {
    id: "calculate-score-finish-round",
    stepNumber: 5,
    shortLabel: "5. Score Math",
    title: "Recipe 5: Calculate Score & Finish a Round",
    kidSummary:
      "How winning points are calculated so you can check the math in your head—and why losing never takes points away!",
    companionFilePath:
      "docs/pseudocode/05-calculate-score-finish-round.pseudo.md",
    sourceModuleHint: "src/server/rounds.ts",
    pseudocode: `AFTER recording a Guess (or clicking Reveal Word):
  1. IF every letter in the secret Word has been uncovered:
       - spareGuesses = 6 - wrong_guesses
       - pointsEarned = (wordLength * 10) + (spareGuesses * 5)
       - UPDATE "rounds" SET status = 'won', points_earned = pointsEarned
       - UPDATE "players" SET
           score = score + pointsEarned,
           wins = wins + 1,
           rounds_played = rounds_played + 1
       - Play the happy celebration bounce and reveal the full Word!
  2. ELSE IF wrong_guesses reaches 6 (or Player clicked Reveal Word):
       - pointsEarned = 0  (Score NEVER goes down!)
       - UPDATE "rounds" SET status = 'lost', points_earned = 0
       - UPDATE "players" SET rounds_played = rounds_played + 1
       - Reveal the secret Word so you can learn it for next time!`,
    realCode: `const remainingSpareGuesses = Math.max(0, 6 - wrongGuesses);
const pointsEarned = wordLength * 10 + remainingSpareGuesses * 5;

await client.query(
  \`UPDATE players
   SET score = score + $1,
       wins = wins + 1,
       rounds_played = rounds_played + 1
   WHERE id = $2\`,
  [pointsEarned, playerId]
);`,
  },
  {
    id: "add-word-to-bank",
    stepNumber: 6,
    shortLabel: "6. Add Word",
    title: "Recipe 6: Add a New Word to the Word Bank",
    kidSummary:
      "How both TypeScript code AND PostgreSQL CHECK constraints guard the 5-to-10-letter no-symbols rule.",
    companionFilePath: "docs/pseudocode/06-add-word-to-bank.pseudo.md",
    sourceModuleHint: "src/server/words.ts",
    pseudocode: `WHEN a Player submits a new Word for the Word Bank:
  1. Trim spaces and convert every letter to UPPERCASE.
  2. Check our Word Bank rules:
       - ONLY letters A through Z (no spaces, hyphens, apostrophes, or numbers)
       - Length MUST be between 5 and 10 letters
       - Category MUST not be blank
  3. INSERT into the "words" table with:
       (word, category, letter_count, added_by_player_id)
  4. Even if someone tries to sneak "CAT" or "DON'T" straight into PostgreSQL
     using pgweb, the database's own CHECK (word ~ '^[A-Z]{5,10}$') rule
     blocks bad data automatically!`,
    realCode: `const normalizedWord = input.word.trim().toUpperCase();
if (!/^[A-Z]{5,10}$/.test(normalizedWord)) {
  throw new ValidationError("Words must be 5 to 10 A-Z letters with no symbols!");
}

await pool.query(
  \`INSERT INTO words (word, category, letter_count, added_by_player_id)
   VALUES ($1, $2, $3, $4)\`,
  [normalizedWord, normalizedCategory, normalizedWord.length, authorId]
);`,
  },
];
