import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import {
  GET as getLatestMatch,
  POST as postMatch,
} from "@/app/api/matches/route";
import {
  GET as getMatch,
  POST as postAdvanceMatch,
} from "@/app/api/matches/[matchId]/route";
import { POST as postPlayer } from "@/app/api/players/route";
import { POST as postRound } from "@/app/api/rounds/route";
import { POST as postGuess } from "@/app/api/rounds/[roundId]/guesses/route";
import { POST as postReveal } from "@/app/api/rounds/[roundId]/reveal/route";
import { seedWordBank } from "@/server/db/seed";
import {
  clearTestTables,
  setupTestDatabase,
  teardownTestDatabase,
} from "./helpers/test-db";

async function upsertPlayer(name: string, avatar?: string) {
  const res = await postPlayer(
    new Request("http://localhost:8080/api/players", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(avatar ? { name, avatar } : { name }),
    })
  );
  return (await res.json()).player;
}

async function guessAllLetters(roundId: number, letters: string[]) {
  let last;
  for (const ch of letters) {
    const res = await postGuess(
      new Request(`http://localhost:8080/api/rounds/${roundId}/guesses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ letter: ch }),
      }),
      { params: Promise.resolve({ roundId: String(roundId) }) }
    );
    last = await res.json();
  }
  return last;
}

async function revealRound(roundId: number) {
  const res = await postReveal(
    new Request(`http://localhost:8080/api/rounds/${roundId}/reveal`, {
      method: "POST",
    }),
    { params: Promise.resolve({ roundId: String(roundId) }) }
  );
  return res.json();
}

async function advanceMatch(matchId: number) {
  const res = await postAdvanceMatch(
    new Request(`http://localhost:8080/api/matches/${matchId}`, {
      method: "POST",
    }),
    { params: Promise.resolve({ matchId: String(matchId) }) }
  );
  return { status: res.status, body: await res.json() };
}

describe("v2 03: Pass-and-Play Multiplayer Matches, escalating rotations, & Match Score", () => {
  beforeAll(async () => {
    await setupTestDatabase({ seedWords: false });
  });

  beforeEach(async () => {
    await clearTestTables({ seedWords: false });
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  test("validates Multiplayer roster size (rejects <2, duplicate, and >6 Players)", async () => {
    const roster = [];
    for (let i = 1; i <= 7; i++) {
      roster.push(await upsertPlayer(`player ${i}`, "panda"));
    }

    const tooFew = await postMatch(
      new Request("http://localhost:8080/api/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "multiplayer",
          playerIds: [roster[0].id],
        }),
      })
    );
    expect(tooFew.status).toBe(400);

    const dup = await postMatch(
      new Request("http://localhost:8080/api/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "multiplayer",
          playerIds: [roster[0].id, roster[0].id],
        }),
      })
    );
    expect(dup.status).toBe(400);

    const tooMany = await postMatch(
      new Request("http://localhost:8080/api/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "multiplayer",
          playerIds: roster.map((p) => p.id),
        }),
      })
    );
    expect(tooMany.status).toBe(400);
  });

  test("resumes an existing standalone in_progress Round in Single Player and restores active Match from GET /api/matches", async () => {
    await seedWordBank([{ word: "TIGER", category: "Animals" }]);
    const maya = await upsertPlayer("maya", "tiger");

    // Start a standalone Round and guess 'T'
    const soloRoundRes = await postRound(
      new Request("http://localhost:8080/api/rounds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId: maya.id }),
      })
    );
    const soloRound = (await soloRoundRes.json()).round;
    await guessAllLetters(soloRound.id, ["T"]);

    // Launching Single Player Match attaches & resumes that exact Round instead of force-marking it lost!
    const matchRes = await postMatch(
      new Request("http://localhost:8080/api/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "single", playerIds: [maya.id] }),
      })
    );
    expect(matchRes.status).toBe(201);
    const matchBody = await matchRes.json();
    expect(matchBody.match.activeRound.id).toBe(soloRound.id);
    expect(matchBody.match.activeRound.maskedLetters[0]).toBe("T");

    // GET /api/matches restores the active Match directly from PostgreSQL without client storage
    const restoredRes = await getLatestMatch();
    const restored = await restoredRes.json();
    expect(restored.match.id).toBe(matchBody.match.id);
    expect(restored.match.activeRound.id).toBe(soloRound.id);
  });

  test("rotates turns across 3 escalating difficulty rotations, tracks fair 0-based Match Score vs career Score, and resumes mid-Match", async () => {
    await seedWordBank([
      { word: "APPLE", category: "Food" }, // Tier 1 (5)
      { word: "PANCAKE", category: "Food" }, // Tier 2 (7)
      { word: "PINEAPPLE", category: "Food" }, // Tier 3 (9)
    ]);

    const maya = await upsertPlayer("maya", "panda");
    const sam = await upsertPlayer("sam", "otter");

    // Give Maya a head-start in career score via a solo Match first so we verify Match Score starts at 0!
    const soloRes = await postMatch(
      new Request("http://localhost:8080/api/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "single", playerIds: [maya.id] }),
      })
    );
    const solo = await soloRes.json();
    await guessAllLetters(solo.match.activeRound.id, ["A", "P", "L", "E"]);

    const createRes = await postMatch(
      new Request("http://localhost:8080/api/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "multiplayer",
          playerIds: [maya.id, sam.id],
        }),
      })
    );
    expect(createRes.status).toBe(201);
    const created = await createRes.json();
    const matchId = created.match.id;

    expect(created.match).toMatchObject({
      mode: "multiplayer",
      status: "in_progress",
      totalRotations: 3,
      currentRotation: 1,
      difficultyTier: 1,
      currentTurnIndex: 0,
    });
    expect(
      created.match.participants.map(
        (p: { name: string; matchScore: number }) => [p.name, p.matchScore]
      )
    ).toEqual([
      ["Maya", 0],
      ["Sam", 0],
    ]);

    // Rotation 1, Turn 0 (Maya): reveals (0 pts)
    await revealRound(created.match.activeRound.id);

    // Advance -> Rotation 1, Turn 1 (Sam, Tier 1: APPLE -> 50 + 30 + 0 = 80 pts)
    const r1t1 = await advanceMatch(matchId);
    expect(r1t1.body.match.currentRotation).toBe(1);
    expect(r1t1.body.match.currentPlayer.name).toBe("Sam");
    expect(r1t1.body.match.activeRound.letterCount).toBe(5);

    const resumedRes = await getMatch(
      new Request(`http://localhost:8080/api/matches/${matchId}`),
      { params: Promise.resolve({ matchId: String(matchId) }) }
    );
    const resumed = await resumedRes.json();
    expect(resumed.match.currentPlayer.name).toBe("Sam");
    expect(resumed.match.activeRound.id).toBe(r1t1.body.match.activeRound.id);

    await guessAllLetters(r1t1.body.match.activeRound.id, ["A", "P", "L", "E"]);

    // Advance -> Rotation 2, Turn 0 (Maya, Tier 2: PANCAKE 7 letters)
    const r2t0 = await advanceMatch(matchId);
    expect(r2t0.body.match.currentRotation).toBe(2);
    expect(r2t0.body.match.difficultyTier).toBe(2);
    expect(r2t0.body.match.currentPlayer.name).toBe("Maya");
    expect(r2t0.body.match.activeRound.letterCount).toBe(7);
    await revealRound(r2t0.body.match.activeRound.id);

    // Advance -> Rotation 2, Turn 1 (Sam, Tier 2: PANCAKE -> 70 + 30 + 15 = 115 pts)
    const r2t1 = await advanceMatch(matchId);
    expect(r2t1.body.match.currentPlayer.name).toBe("Sam");
    await guessAllLetters(r2t1.body.match.activeRound.id, [
      "P",
      "A",
      "N",
      "C",
      "K",
      "E",
    ]);

    // Advance -> Rotation 3, Turn 0 (Maya, Tier 3: PINEAPPLE 9 letters)
    const r3t0 = await advanceMatch(matchId);
    expect(r3t0.body.match.currentRotation).toBe(3);
    expect(r3t0.body.match.difficultyTier).toBe(3);
    expect(r3t0.body.match.activeRound.letterCount).toBe(9);
    await revealRound(r3t0.body.match.activeRound.id);

    // Advance -> Rotation 3, Turn 1 (Sam, Tier 3: PINEAPPLE -> 90 + 30 + 30 = 150 pts)
    const r3t1 = await advanceMatch(matchId);
    await guessAllLetters(r3t1.body.match.activeRound.id, [
      "P",
      "I",
      "N",
      "E",
      "A",
      "L",
    ]);

    const completed = await advanceMatch(matchId);
    expect(completed.body.match.status).toBe("completed");
    expect(completed.body.match.winnerPlayerIds).toEqual([sam.id]);
    const samStanding = completed.body.match.participants.find(
      (p: { playerId: number }) => p.playerId === sam.id
    );
    expect(samStanding.matchScore).toBe(345);
    expect(samStanding.careerScore).toBe(345);
  });

  test("awards shared Match Winner crowns when top Players tie after 3 rotations", async () => {
    await seedWordBank([
      { word: "APPLE", category: "Food" },
      { word: "PANCAKE", category: "Food" },
      { word: "PINEAPPLE", category: "Food" },
    ]);

    const maya = await upsertPlayer("maya", "panda");
    const sam = await upsertPlayer("sam", "otter");

    const createRes = await postMatch(
      new Request("http://localhost:8080/api/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "multiplayer",
          playerIds: [maya.id, sam.id],
        }),
      })
    );
    const created = await createRes.json();
    const matchId = created.match.id;

    // Rotation 1: both solve APPLE flawlessly (80 pts each)
    await guessAllLetters(created.match.activeRound.id, ["A", "P", "L", "E"]);
    const r1t1 = await advanceMatch(matchId);
    await guessAllLetters(r1t1.body.match.activeRound.id, ["A", "P", "L", "E"]);

    // Rotation 2: both reveal (0 pts each)
    const r2t0 = await advanceMatch(matchId);
    await revealRound(r2t0.body.match.activeRound.id);
    const r2t1 = await advanceMatch(matchId);
    await revealRound(r2t1.body.match.activeRound.id);

    // Rotation 3: both solve PINEAPPLE flawlessly (150 pts each -> 230 tied Match Score!)
    const r3t0 = await advanceMatch(matchId);
    await guessAllLetters(r3t0.body.match.activeRound.id, [
      "P",
      "I",
      "N",
      "E",
      "A",
      "L",
    ]);
    const r3t1 = await advanceMatch(matchId);
    await guessAllLetters(r3t1.body.match.activeRound.id, [
      "P",
      "I",
      "N",
      "E",
      "A",
      "L",
    ]);

    const completed = await advanceMatch(matchId);
    expect(completed.body.match.status).toBe("completed");
    expect(completed.body.match.winnerPlayerIds).toEqual([maya.id, sam.id]);
  });
});
