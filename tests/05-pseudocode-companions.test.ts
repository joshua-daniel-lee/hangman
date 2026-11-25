import fs from "node:fs/promises";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { POST as postPlayer } from "@/app/api/players/route";
import { POST as postRound } from "@/app/api/rounds/route";
import { POST as postGuess } from "@/app/api/rounds/[roundId]/guesses/route";
import { POST as postReveal } from "@/app/api/rounds/[roundId]/reveal/route";
import { POST as postWord } from "@/app/api/words/route";
import {
  PSEUDOCODE_RECIPES,
  type PseudocodeRecipeId,
} from "@/learning/pseudocode-recipes";
import {
  clearTestTables,
  setupTestDatabase,
  teardownTestDatabase,
} from "./helpers/test-db";

describe("05: Side-by-side Pseudocode companion docs & live recipe highlighting", () => {
  beforeAll(async () => {
    await setupTestDatabase({ seedWords: false });
  });

  beforeEach(async () => {
    await clearTestTables({ seedWords: false });
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  test("all six Pseudocode recipes have synchronized .pseudo.md companion files in docs/pseudocode/", async () => {
    const expectedIds: PseudocodeRecipeId[] = [
      "select-or-create-player",
      "pick-unplayed-secret-word",
      "check-letter-guess",
      "draw-stick-figure-gallows",
      "calculate-score-finish-round",
      "add-word-to-bank",
    ];

    expect(PSEUDOCODE_RECIPES.map((r) => r.id)).toEqual(expectedIds);

    for (const recipe of PSEUDOCODE_RECIPES) {
      const fullPath = path.join(process.cwd(), recipe.companionFilePath);
      const markdown = await fs.readFile(fullPath, "utf8");
      expect(markdown).toContain(recipe.title);
      expect(markdown).toContain(recipe.pseudocode.trim());
      expect(markdown).toContain(recipe.realCode.trim());
    }
  });

  test("every gameplay and Word Bank action returns its matching activeRecipeId for auto-highlighting", async () => {
    const validIds = new Set(PSEUDOCODE_RECIPES.map((r) => r.id));

    const pRes = await postPlayer(
      new Request("http://localhost:8080/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Maya" }),
      })
    );
    const pBody = await pRes.json();
    expect(pBody.activeRecipeId).toBe("select-or-create-player");
    expect(validIds.has(pBody.activeRecipeId)).toBe(true);

    const wRes = await postWord(
      new Request("http://localhost:8080/api/words", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          word: "PLANET",
          category: "Space",
          playerId: pBody.player.id,
        }),
      })
    );
    const wBody = await wRes.json();
    expect(wBody.activeRecipeId).toBe("add-word-to-bank");

    const rRes = await postRound(
      new Request("http://localhost:8080/api/rounds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId: pBody.player.id }),
      })
    );
    const rBody = await rRes.json();
    expect(rBody.activeRecipeId).toBe("pick-unplayed-secret-word");

    // Correct Guess -> check-letter-guess
    const hitRes = await postGuess(
      new Request(`http://localhost:8080/api/rounds/${rBody.round.id}/guesses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ letter: "P" }),
      }),
      { params: Promise.resolve({ roundId: String(rBody.round.id) }) }
    );
    const hitBody = await hitRes.json();
    expect(hitBody.activeRecipeId).toBe("check-letter-guess");

    // Missed Guess -> draw-stick-figure-gallows
    const missRes = await postGuess(
      new Request(`http://localhost:8080/api/rounds/${rBody.round.id}/guesses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ letter: "Z" }),
      }),
      { params: Promise.resolve({ roundId: String(rBody.round.id) }) }
    );
    const missBody = await missRes.json();
    expect(missBody.activeRecipeId).toBe("draw-stick-figure-gallows");

    // Finishing Round -> calculate-score-finish-round
    const endRes = await postReveal(
      new Request(`http://localhost:8080/api/rounds/${rBody.round.id}/reveal`, {
        method: "POST",
      }),
      { params: Promise.resolve({ roundId: String(rBody.round.id) }) }
    );
    const endBody = await endRes.json();
    expect(endBody.activeRecipeId).toBe("calculate-score-finish-round");
  });
});
