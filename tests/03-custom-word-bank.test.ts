import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { POST as postPlayer } from "@/app/api/players/route";
import { POST as postRound } from "@/app/api/rounds/route";
import { POST as postReveal } from "@/app/api/rounds/[roundId]/reveal/route";
import { GET as getWords, POST as postWord } from "@/app/api/words/route";
import { getPool } from "@/server/db/pool";
import {
  clearTestTables,
  setupTestDatabase,
  teardownTestDatabase,
} from "./helpers/test-db";

describe("03: Custom Word Bank contributions, author attribution, & DB constraints", () => {
  beforeAll(async () => {
    await setupTestDatabase({ seedWords: false });
  });

  beforeEach(async () => {
    await clearTestTables({ seedWords: false });
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  test("active Player can add a 5-10 letter A-Z Word normalized to uppercase with author attribution and play it in a Round", async () => {
    const playerRes = await postPlayer(
      new Request("http://localhost:8080/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Maya" }),
      })
    );
    const { player } = await playerRes.json();

    const addRes = await postWord(
      new Request("http://localhost:8080/api/words", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          word: "  stRawBerry  ",
          category: "  Food ",
          playerId: player.id,
        }),
      })
    );
    expect(addRes.status).toBe(201);
    const added = await addRes.json();

    expect(added.word).toMatchObject({
      word: "STRAWBERRY",
      category: "Food",
      letterCount: 10,
      addedByPlayerId: player.id,
      addedByPlayerName: "Maya",
    });

    const listRes = await getWords();
    const listed = await listRes.json();
    expect(listed.totalWords).toBe(1);

    // Immediately eligible to be drawn in a Round!
    const roundRes = await postRound(
      new Request("http://localhost:8080/api/rounds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId: player.id }),
      })
    );
    const { round } = await roundRes.json();
    expect(round.letterCount).toBe(10);
    expect(round.category).toBe("Food");

    const revealRes = await postReveal(
      new Request(`http://localhost:8080/api/rounds/${round.id}/reveal`, {
        method: "POST",
      }),
      { params: Promise.resolve({ roundId: String(round.id) }) }
    );
    const revealed = await revealRes.json();
    expect(revealed.round.revealedWord).toBe("STRAWBERRY");
  });

  test("rejects short, long, symbol/space/number, missing-category, and duplicate Words with friendly explanations", async () => {
    const playerRes = await postPlayer(
      new Request("http://localhost:8080/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Maya" }),
      })
    );
    const { player } = await playerRes.json();

    await postWord(
      new Request("http://localhost:8080/api/words", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          word: "DOLPHIN",
          category: "Ocean",
          playerId: player.id,
        }),
      })
    );

    const invalidCases = [
      { word: "CATS", category: "Animals" }, // < 5 letters
      { word: "STRAWBERRIES", category: "Food" }, // > 10 letters
      { word: "DON'T", category: "School" }, // apostrophe
      { word: "T-SHIRT", category: "School" }, // hyphen
      { word: "ICE CREAM", category: "Food" }, // space
      { word: "ROBOT7", category: "Space" }, // digit
      { word: "PLANET", category: "   " }, // missing category
      { word: "dolphin", category: "Ocean" }, // duplicate
    ];

    for (const payload of invalidCases) {
      const res = await postWord(
        new Request("http://localhost:8080/api/words", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, playerId: player.id }),
        })
      );
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(typeof body.error).toBe("string");
      expect(body.error.length).toBeGreaterThan(8);
    }
  });

  test("PostgreSQL schema CHECK and UNIQUE constraints reject invalid direct database inserts (as in pgweb)", async () => {
    const pool = getPool();

    await expect(
      pool.query(
        "INSERT INTO words (word, category, letter_count) VALUES ('CAT', 'Animals', 3)"
      )
    ).rejects.toThrow();

    await expect(
      pool.query(
        "INSERT INTO words (word, category, letter_count) VALUES ('DON''T', 'School', 5)"
      )
    ).rejects.toThrow();

    await expect(
      pool.query(
        "INSERT INTO words (word, category, letter_count) VALUES ('planet', 'Space', 6)"
      )
    ).rejects.toThrow();
  });
});
