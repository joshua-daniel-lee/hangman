import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { POST as postMatch } from "@/app/api/matches/route";
import {
  GET as getMatch,
  POST as postAdvanceMatch,
} from "@/app/api/matches/[matchId]/route";
import { GET, POST } from "@/app/api/players/route";
import { POST as postGuess } from "@/app/api/rounds/[roundId]/guesses/route";
import { getPool } from "@/server/db/pool";
import { seedWordBank } from "@/server/db/seed";
import {
  clearTestTables,
  setupTestDatabase,
  teardownTestDatabase,
} from "./helpers/test-db";

describe("v2 01: Auto-capitalized Players, 9 Winter Zoo Animal Avatars (including Owl), & point-safe avatar switching", () => {
  beforeAll(async () => {
    await setupTestDatabase({ seedWords: false });
  });

  beforeEach(async () => {
    await clearTestTables({ seedWords: false });
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  test("database trigger auto-capitalizes Player names via API and raw SQL while persisting all 9 Animal Avatars including Owl", async () => {
    const createRes = await POST(
      new Request("http://localhost:8080/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "  uncle   josh  ", avatar: "owl" }),
      })
    );
    expect(createRes.status).toBe(200);
    const created = await createRes.json();

    expect(created.player).toMatchObject({
      name: "Uncle Josh",
      avatar: "owl",
      score: 0,
      wins: 0,
      roundsPlayed: 0,
    });
    expect(created.isNewPlayer).toBe(true);
    expect(created.xrayEntries).toBeUndefined();

    // Direct PostgreSQL INSERT & UPDATE also auto-capitalize and accept 'owl' & 'otter'
    const pool = getPool();
    const rawInsert = await pool.query<{ name: string; avatar: string }>(
      `INSERT INTO players (name, avatar) VALUES ('  mAYA   lEE ', 'otter') RETURNING name, avatar`
    );
    expect(rawInsert.rows[0]).toEqual({ name: "Maya Lee", avatar: "otter" });

    const listRes = await GET();
    const listed = await listRes.json();
    expect(
      listed.scoreboard.map((p: { name: string; avatar: string }) => [
        p.name,
        p.avatar,
      ])
    ).toEqual([
      ["Maya Lee", "otter"],
      ["Uncle Josh", "owl"],
    ]);
  });

  test("changing a Player's Animal Avatar before or mid-Match preserves 100% of career Score, Wins, Rounds Played, and Match Score", async () => {
    await seedWordBank([{ word: "APPLE", category: "Food" }]);

    const mayaRes = await POST(
      new Request("http://localhost:8080/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "maya", avatar: "penguin" }),
      })
    );
    const maya = (await mayaRes.json()).player;

    const samRes = await POST(
      new Request("http://localhost:8080/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "sam", avatar: "capybara" }),
      })
    );
    const sam = (await samRes.json()).player;

    // Start a 2-Player Match and have Maya win Round 1 so she has both Match Score and career Score
    const matchRes = await postMatch(
      new Request("http://localhost:8080/api/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "multiplayer",
          playerIds: [maya.id, sam.id],
        }),
      })
    );
    const createdMatch = (await matchRes.json()).match;
    const round1Id = createdMatch.activeRound.id;

    // Solve 'APPLE' with zero misses -> 50 + 30 = 80 pts!
    for (const ch of ["A", "P", "L", "E"]) {
      const gRes = await postGuess(
        new Request(`http://localhost:8080/api/rounds/${round1Id}/guesses`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ letter: ch }),
        }),
        { params: Promise.resolve({ roundId: String(round1Id) }) }
      );
      if (gRes.status === 200) {
        const gBody = await gRes.json();
        if (gBody.round.status === "won") break;
      }
    }

    await postAdvanceMatch(
      new Request(`http://localhost:8080/api/matches/${createdMatch.id}`, {
        method: "POST",
      }),
      { params: Promise.resolve({ matchId: String(createdMatch.id) }) }
    );

    // Swap Maya's avatar to 'owl' mid-Match!
    const swapRes = await POST(
      new Request("http://localhost:8080/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "MAYA", avatar: "owl" }),
      })
    );
    expect(swapRes.status).toBe(200);
    const swapped = await swapRes.json();
    expect(swapped.player).toMatchObject({
      id: maya.id,
      name: "Maya",
      avatar: "owl",
      wins: 1,
      roundsPlayed: 1,
    });
    expect(swapped.player.score).toBe(80);

    // Re-selecting without avatar keeps 'owl' and keeps points
    const keepRes = await POST(
      new Request("http://localhost:8080/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "maya" }),
      })
    );
    const kept = await keepRes.json();
    expect(kept.player.avatar).toBe("owl");
    expect(kept.player.score).toBe(swapped.player.score);

    // Hydrated Match snapshot reflects 'owl' with Match Score untouched!
    const hydratedMatchRes = await getMatch(
      new Request(`http://localhost:8080/api/matches/${createdMatch.id}`),
      { params: Promise.resolve({ matchId: String(createdMatch.id) }) }
    );
    const hydratedMatch = (await hydratedMatchRes.json()).match;
    const mayaParticipant = hydratedMatch.participants.find(
      (p: { playerId: number }) => p.playerId === maya.id
    );
    expect(mayaParticipant).toMatchObject({
      avatar: "owl",
      matchScore: swapped.player.score,
      roundsWon: 1,
      careerScore: swapped.player.score,
    });
  });

  test("rejects invalid Player display names and unsupported Animal Avatar IDs", async () => {
    for (const badPayload of [
      { name: "   ", avatar: "panda" },
      { name: "A".repeat(21), avatar: "panda" },
      { name: "Maya!", avatar: "panda" },
      { name: "Maya", avatar: "dragon" },
    ]) {
      const res = await POST(
        new Request("http://localhost:8080/api/players", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(badPayload),
        })
      );
      expect(res.status).toBe(400);
    }
  });
});
