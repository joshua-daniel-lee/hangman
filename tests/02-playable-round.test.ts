import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { POST as postPlayer } from "@/app/api/players/route";
import { POST as postRound } from "@/app/api/rounds/route";
import { POST as postGuess } from "@/app/api/rounds/[roundId]/guesses/route";
import { POST as postReveal } from "@/app/api/rounds/[roundId]/reveal/route";
import { getPool } from "@/server/db/pool";
import { seedWordBank } from "@/server/db/seed";
import {
  clearTestTables,
  setupTestDatabase,
  teardownTestDatabase,
} from "./helpers/test-db";

async function createPlayer(name: string) {
  const res = await postPlayer(
    new Request("http://localhost:8080/api/players", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    })
  );
  return res.json();
}

async function startOrResumeRound(playerId: number) {
  const res = await postRound(
    new Request("http://localhost:8080/api/rounds", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ playerId }),
    })
  );
  return { status: res.status, body: await res.json() };
}

async function submitGuess(roundId: number, letter: string) {
  const res = await postGuess(
    new Request(`http://localhost:8080/api/rounds/${roundId}/guesses`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ letter }),
    }),
    { params: Promise.resolve({ roundId: String(roundId) }) }
  );
  return { status: res.status, body: await res.json() };
}

async function revealRound(roundId: number) {
  const res = await postReveal(
    new Request(`http://localhost:8080/api/rounds/${roundId}/reveal`, {
      method: "POST",
    }),
    { params: Promise.resolve({ roundId: String(roundId) }) }
  );
  return { status: res.status, body: await res.json() };
}

describe("v2 02: 3rd-5th grade 3-tier Word Bank, escalating bonuses, & 3-miss Auto-Hint", () => {
  beforeAll(async () => {
    await setupTestDatabase({ seedWords: false });
  });

  beforeEach(async () => {
    await clearTestTables({ seedWords: false });
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  test("starter Word Bank seeds ~96 3rd-5th grade Words balanced across Tier 1 (5-6), Tier 2 (7-8), and Tier 3 (9-10)", async () => {
    const total = await seedWordBank();
    expect(total).toBeGreaterThanOrEqual(90);

    const pool = getPool();
    const counts = await pool.query<{
      tier1: string;
      tier2: string;
      tier3: string;
    }>(`
      SELECT
        COUNT(*) FILTER (WHERE letter_count BETWEEN 5 AND 6)::text AS tier1,
        COUNT(*) FILTER (WHERE letter_count BETWEEN 7 AND 8)::text AS tier2,
        COUNT(*) FILTER (WHERE letter_count BETWEEN 9 AND 10)::text AS tier3
      FROM words
    `);

    expect(Number(counts.rows[0].tier1)).toBeGreaterThanOrEqual(24);
    expect(Number(counts.rows[0].tier2)).toBeGreaterThanOrEqual(24);
    expect(Number(counts.rows[0].tier3)).toBeGreaterThanOrEqual(24);
  });

  test("solo Rounds escalate across Tiers 1 -> 2 -> 3 and award +0 / +15 / +30 tier bonuses", async () => {
    await seedWordBank([
      { word: "TIGER", category: "Animals" }, // 5 letters (Tier 1)
      { word: "DOLPHIN", category: "Ocean" }, // 7 letters (Tier 2)
      { word: "BUTTERFLY", category: "Nature" }, // 9 letters (Tier 3)
    ]);

    const { player } = await createPlayer("Maya");

    // Round 1 -> Tier 1 (5 letters, 0 misses): (5 * 10) + (6 * 5) + 0 = 80 pts
    const { body: r1 } = await startOrResumeRound(player.id);
    expect(r1.round.difficultyTier).toBe(1);
    expect(r1.round.letterCount).toBe(5);
    for (const ch of ["T", "I", "G", "E", "R"]) {
      await submitGuess(r1.round.id, ch);
    }

    // Round 2 -> Tier 2 (7 letters, 0 misses): (7 * 10) + (6 * 5) + 15 = 115 pts
    const { body: r2 } = await startOrResumeRound(player.id);
    expect(r2.round.difficultyTier).toBe(2);
    expect(r2.round.letterCount).toBe(7);
    let r2Win;
    for (const ch of ["D", "O", "L", "P", "H", "I", "N"]) {
      r2Win = await submitGuess(r2.round.id, ch);
    }
    expect(r2Win!.body.round.pointsEarned).toBe(115);

    // Round 3 -> Tier 3 (9 letters, 0 misses): (9 * 10) + (6 * 5) + 30 = 150 pts
    const { body: r3 } = await startOrResumeRound(player.id);
    expect(r3.round.difficultyTier).toBe(3);
    expect(r3.round.letterCount).toBe(9);
    let r3Win;
    for (const ch of ["B", "U", "T", "E", "R", "F", "L", "Y"]) {
      r3Win = await submitGuess(r3.round.id, ch);
    }
    expect(r3Win!.body.round.pointsEarned).toBe(150);
    expect(r3Win!.body.player.score).toBe(80 + 115 + 150);
  });

  test("3 consecutive misses triggers a free Auto-Hint (when wrongGuesses < 6), resets on hits, and prioritizes 6th-miss loss", async () => {
    await seedWordBank([{ word: "PLANET", category: "Space" }]);
    const { player } = await createPlayer("Maya");
    const { body: started } = await startOrResumeRound(player.id);
    const roundId = started.round.id;

    // 2 misses -> hit 'P' (resets streak!) -> 1 miss: total wrongGuesses = 3, consecutive = 1 -> NO Auto-Hint!
    await submitGuess(roundId, "B");
    await submitGuess(roundId, "C");
    const hitRes = await submitGuess(roundId, "P");
    expect(hitRes.body.round.consecutiveMisses).toBe(0);
    const missAfterHit = await submitGuess(roundId, "D");
    expect(missAfterHit.body.round.wrongGuesses).toBe(3);
    expect(missAfterHit.body.round.consecutiveMisses).toBe(1);
    expect(missAfterHit.body.autoHintLetter).toBeNull();

    // Now 2 more misses in a row ('F', 'G') -> consecutiveMisses hits 3 at wrongGuesses = 5 (< 6) -> Auto-Hint fires!
    await submitGuess(roundId, "F");
    const hintTrigger = await submitGuess(roundId, "G");
    expect(hintTrigger.body.round.wrongGuesses).toBe(5);
    expect(hintTrigger.body.round.consecutiveMisses).toBe(0);
    expect(hintTrigger.body.round.hintsUsed).toBe(1);
    const hinted = hintTrigger.body.autoHintLetter;
    expect(["L", "A", "N", "E", "T"]).toContain(hinted);
    expect(hintTrigger.body.round.maskedLetters).toContain(hinted);

    // 6th miss ends Round as 'lost' without Auto-Hint
    const lossRes = await submitGuess(roundId, "H");
    expect(lossRes.body.round.status).toBe("lost");
    expect(lossRes.body.autoHintLetter).toBeNull();
    expect(lossRes.body.round.revealedWord).toBe("PLANET");
  });

  test("Auto-Hint never solves the final remaining unguessed letter of a Word", async () => {
    await seedWordBank([{ word: "BANANA", category: "Food" }]);
    const { player } = await createPlayer("Maya");
    const { body: started } = await startOrResumeRound(player.id);
    const roundId = started.round.id;

    // Uncover 'B' and 'A' -> only 'N' is left unrevealed!
    await submitGuess(roundId, "B");
    await submitGuess(roundId, "A");

    // Miss 3 times in a row ('C', 'D', 'F')
    await submitGuess(roundId, "C");
    await submitGuess(roundId, "D");
    const thirdMiss = await submitGuess(roundId, "F");

    expect(thirdMiss.body.autoHintLetter).toBeNull();
    expect(thirdMiss.body.round.status).toBe("in_progress");
    expect(thirdMiss.body.round.maskedLetters).toEqual([
      "B",
      "A",
      null,
      "A",
      null,
      "A",
    ]);

    await revealRound(roundId);
  });
});
