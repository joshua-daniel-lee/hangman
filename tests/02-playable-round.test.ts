import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { GET as getPlayers, POST as postPlayer } from "@/app/api/players/route";
import { POST as postRound } from "@/app/api/rounds/route";
import { POST as postGuess } from "@/app/api/rounds/[roundId]/guesses/route";
import { POST as postReveal } from "@/app/api/rounds/[roundId]/reveal/route";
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

describe("02: Playable Hangman Round, Word Bank selection, & Score math", () => {
  beforeAll(async () => {
    await setupTestDatabase({ seedWords: false });
  });

  beforeEach(async () => {
    await clearTestTables({ seedWords: false });
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  test("starter Word Bank seeds 60-80 valid 5-10 letter A-Z fourth-grade Words across Categories and masks secret Word while in_progress", async () => {
    const seededCount = await seedWordBank();
    expect(seededCount).toBeGreaterThanOrEqual(60);
    expect(seededCount).toBeLessThanOrEqual(80);

    const { player } = await createPlayer("Maya");
    const { status, body } = await startOrResumeRound(player.id);

    expect(status).toBe(200);
    expect(body.round.status).toBe("in_progress");
    expect(body.round.letterCount).toBeGreaterThanOrEqual(5);
    expect(body.round.letterCount).toBeLessThanOrEqual(10);
    expect(body.round.category.length).toBeGreaterThan(0);
    expect(body.round.maskedLetters).toEqual(
      Array(body.round.letterCount).fill(null)
    );
    expect(body.round.wrongGuesses).toBe(0);
    expect(body.round.revealedWord).toBeNull();
    expect(JSON.stringify(body)).not.toMatch(/"word"\s*:/i);
  });

  test("wins award (wordLength * 10) + (remainingGuesses * 5) points, ignore duplicate Guesses, and rank Scoreboard", async () => {
    await seedWordBank([{ word: "PLANET", category: "Space" }]);
    const { player: maya } = await createPlayer("Maya");
    const { player: josh } = await createPlayer("Josh");

    const { body: startBody } = await startOrResumeRound(maya.id);
    const roundId = startBody.round.id;

    // 1 miss ('Z') + duplicate 'Z' (ignored, still 1 miss)
    const miss1 = await submitGuess(roundId, "z");
    expect(miss1.body.round.wrongGuesses).toBe(1);
    expect(miss1.body.duplicate).toBe(false);

    const dupMiss = await submitGuess(roundId, "Z");
    expect(dupMiss.body.duplicate).toBe(true);
    expect(dupMiss.body.round.wrongGuesses).toBe(1);

    // Re-selecting Maya auto-resumes her single in_progress Round
    const resumedViaPlayer = await createPlayer("maya");
    expect(resumedViaPlayer.activeRound.id).toBe(roundId);
    expect(resumedViaPlayer.activeRound.wrongGuesses).toBe(1);

    for (const letter of ["P", "L", "A", "N", "E"]) {
      const partial = await submitGuess(roundId, letter);
      expect(partial.body.round.status).toBe("in_progress");
      expect(partial.body.round.revealedWord).toBeNull();
    }

    // Final letter 'T': 6 letters * 10 = 60, plus (6 - 1) * 5 = 25 -> 85 points!
    const winRes = await submitGuess(roundId, "T");
    expect(winRes.status).toBe(200);
    expect(winRes.body.round.status).toBe("won");
    expect(winRes.body.round.revealedWord).toBe("PLANET");
    expect(winRes.body.round.pointsEarned).toBe(85);
    expect(winRes.body.player).toMatchObject({
      score: 85,
      wins: 1,
      roundsPlayed: 1,
    });

    // Josh wins with 0 misses: 60 + 30 = 90 points -> ranks #1 ahead of Maya!
    const { body: joshStart } = await startOrResumeRound(josh.id);
    for (const letter of ["P", "L", "A", "N", "E", "T"]) {
      await submitGuess(joshStart.round.id, letter);
    }

    const sbRes = await getPlayers();
    const { scoreboard } = await sbRes.json();
    expect(scoreboard.map((p: { name: string; score: number }) => [p.name, p.score])).toEqual([
      ["Josh", 90],
      ["Maya", 85],
    ]);
  });

  test("6 wrong Guesses or Reveal Word ends Round as a 0-point loss, reveals Word, and never subtracts Score", async () => {
    await seedWordBank([{ word: "BANANA", category: "Food" }]);
    const { player } = await createPlayer("Maya");

    // Win Round 1 first for 90 points (6 * 10 + 6 * 5)
    const { body: r1 } = await startOrResumeRound(player.id);
    for (const ch of ["B", "A", "N"]) {
      await submitGuess(r1.round.id, ch);
    }

    // Round 2: lose via 6 wrong guesses
    const { body: r2 } = await startOrResumeRound(player.id);
    for (const wrong of ["C", "D", "F", "G", "H", "J"]) {
      await submitGuess(r2.round.id, wrong);
    }
    const lostCheck = await submitGuess(r2.round.id, "K");
    expect(lostCheck.status).toBe(400);

    // Round 3: end early via Reveal Word
    const { body: r3 } = await startOrResumeRound(player.id);
    const revealed = await revealRound(r3.round.id);
    expect(revealed.status).toBe(200);
    expect(revealed.body.round.status).toBe("lost");
    expect(revealed.body.round.pointsEarned).toBe(0);
    expect(revealed.body.round.revealedWord).toBe("BANANA");
    expect(revealed.body.player).toMatchObject({
      score: 90,
      wins: 1,
      roundsPlayed: 3,
    });
  });

  test("unplayed Words are drawn first for a Player and wrap around cleanly after exhausting the Word Bank", async () => {
    await seedWordBank([
      { word: "PLANET", category: "Space" },
      { word: "DOLPHIN", category: "Ocean" },
      { word: "VOLCANO", category: "Nature" },
    ]);
    const { player } = await createPlayer("Maya");

    const seen = new Set<string>();
    for (let i = 0; i < 3; i++) {
      const { body } = await startOrResumeRound(player.id);
      const ended = await revealRound(body.round.id);
      seen.add(ended.body.round.revealedWord);
    }
    expect(seen).toEqual(new Set(["PLANET", "DOLPHIN", "VOLCANO"]));

    // 4th Round wraps around cleanly
    const { status, body: round4 } = await startOrResumeRound(player.id);
    expect(status).toBe(200);
    expect(round4.round.status).toBe("in_progress");
    const ended4 = await revealRound(round4.round.id);
    expect(["PLANET", "DOLPHIN", "VOLCANO"]).toContain(
      ended4.body.round.revealedWord
    );
  });
});
