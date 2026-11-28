# Recipe 1: Auto-Capitalize Player Names & Pick an Animal Avatar

> **Paired Real Code Modules:** `src/server/db/schema.sql` & `src/server/players.ts`

How PostgreSQL automatically capitalizes every word of your **Player** name using a database trigger and remembers your favorite **Animal Avatar**!

## Plain-English Pseudocode

```text
WHEN someone types a Player name and picks one of the 9 Winter Zoo Animal Avatars
(panda, penguin, tiger, otter, capybara, sloth, giraffe, elephant, or owl):
  1. PostgreSQL runs a BEFORE INSERT OR UPDATE trigger automatically:
       - Trims extra spaces at the start and end
       - Squishes double spaces into one single space
       - Capitalizes the first letter of each word ("maya" -> "Maya", "uncle josh" -> "Uncle Josh")
  2. Check if a Player with LOWER(name) already exists in the "players" table:
       - IF YES: keep 100% of their career Score, Wins, and Match Score, and update their Animal Avatar anytime they swap!
       - IF NO:  INSERT a brand-new Player row starting at 0 Score with their chosen Animal Avatar.
```

## Real SQL & TypeScript Code

```sql
CREATE OR REPLACE FUNCTION normalize_player_name_fn()
RETURNS TRIGGER AS $$
BEGIN
  NEW.name := INITCAP(BTRIM(REGEXP_REPLACE(NEW.name, '\s+', ' ', 'g')));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```
