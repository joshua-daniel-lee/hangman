# Recipe 2: Selectable Low, Medium, & Hard Rounds + Multiplayer Rotations

> **Paired Real Code Modules:** `src/server/matches.ts`, `src/shared/tiers.ts`, & `src/server/rounds.ts`

How **Single Player** and **Multiplayer** **Matches** let **Players** pick **Low** (`5–6` letters), **Medium** (`7–8` letters, `+15` bonus), **Hard** (`9–10` letters, `+30` bonus), or **Escalating** (`Low → Med → Hard`), and switch difficulty freely between solo **Rounds**!

## Plain-English Pseudocode

```text
WHEN a Match starts or advances to the next Round:
  1. Resolve the Difficulty Tier from the Match's difficulty_plan:
       - 'tier_1' (Low)        -> 5 to 6 letters (+0 bonus)
       - 'tier_2' (Medium)     -> 7 to 8 letters (+15 bonus)
       - 'tier_3' (Hard)       -> 9 to 10 letters (+30 bonus)
       - 'escalating'          -> Rotation 1 = Low, Rotation 2 = Medium, Rotation 3 = Hard
       (In Single Player, the Player can also pick Low, Med, or Hard before each next Round!)
  2. Ask the "words" table for a 3rd-to-5th-grade Word in that length tier
     that this Player has NOT played yet (wrapping around within that tier if needed).
  3. When the Match finishes, crown the highest positive Match Score winner(s)
     (or show an encouraging rematch banner if the top Match Score is 0)!
```

## Real SQL & TypeScript Code

```sql
SELECT w.id, w.word, w.category, w.letter_count
FROM words w
WHERE w.letter_count BETWEEN $2 AND $3
  AND NOT EXISTS (
    SELECT 1 FROM rounds r
    WHERE r.player_id = $1 AND r.word_id = w.id
  )
ORDER BY RANDOM()
LIMIT 1;
```
