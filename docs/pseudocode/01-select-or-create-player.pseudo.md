# Recipe 1: Select or Create a Player

> **Paired Real Code Module:** `src/server/players.ts`

How the game finds your name in PostgreSQL (even if you type lowercase!) or creates a brand-new row in the `players` table.

## Plain-English Pseudocode

```text
WHEN someone types a Player name:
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
  6. Sort all Players from highest Score to lowest for the Scoreboard.
```

## Real TypeScript & SQL Code

```ts
const existing = await pool.query(
  `SELECT id, name, score, wins, rounds_played
   FROM players
   WHERE LOWER(name) = LOWER($1)
   LIMIT 1`,
  [name]
);

if (existing.rows.length === 0) {
  await pool.query(
    `INSERT INTO players (name) VALUES ($1)`,
    [name]
  );
}
```
