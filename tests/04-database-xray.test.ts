import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { GET as getPlayers, POST as postPlayer } from "@/app/api/players/route";
import { POST as postRound } from "@/app/api/rounds/route";
import { POST as postGuess } from "@/app/api/rounds/[roundId]/guesses/route";
import { POST as postReveal } from "@/app/api/rounds/[roundId]/reveal/route";
import { POST as postWord } from "@/app/api/words/route";
import { seedWordBank } from "@/server/db/seed";
import {
  clearTestTables,
  setupTestDatabase,
  teardownTestDatabase,
} from "./helpers/test-db";

describe("04: Live Database X-Ray telemetry & anti-spoiler masking", () => {
  beforeAll(async () => {
    await setupTestDatabase({ seedWords: false });
  });

  beforeEach(async () => {
    await clearTestTables({ seedWords: false });
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  test("every Player, Scoreboard, Word Bank, Round, Guess, and Reveal operation emits structured Database X-Ray entries", async () => {
    const createPlayerRes = await postPlayer(
      new Request("http://localhost:8080/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Maya" }),
      })
    );
    const createdPlayer = await createPlayerRes.json();
    expect(createdPlayer.xrayEntries.length).toBeGreaterThan(0);
    expect(createdPlayer.xrayEntries[0]).toMatchObject({
      summary: expect.any(String),
      tables: expect.arrayContaining(["players"]),
      sql: expect.stringMatching(/SELECT|INSERT/i),
      rowCount: expect.any(Number),
    });

    const sbRes = await getPlayers();
    const sb = await sbRes.json();
    expect(sb.xrayEntries.length).toBeGreaterThan(0);

    const wordRes = await postWord(
      new Request("http://localhost:8080/api/words", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          word: "GIRAFFE",
          category: "Animals",
          playerId: createdPlayer.player.id,
        }),
      })
    );
    const addedWord = await wordRes.json();
    expect(addedWord.xrayEntries.some((e: { tables: string[] }) => e.tables.includes("words"))).toBe(
      true
    );

    const roundRes = await postRound(
      new Request("http://localhost:8080/api/rounds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId: createdPlayer.player.id }),
      })
    );
    const started = await roundRes.json();
    expect(started.xrayEntries.some((e: { tables: string[] }) => e.tables.includes("rounds"))).toBe(
      true
    );

    const guessRes = await postGuess(
      new Request(`http://localhost:8080/api/rounds/${started.round.id}/guesses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ letter: "G" }),
      }),
      { params: Promise.resolve({ roundId: String(started.round.id) }) }
    );
    const guessed = await guessRes.json();
    expect(guessed.xrayEntries.some((e: { tables: string[] }) => e.tables.includes("guesses"))).toBe(
      true
    );

    const revealRes = await postReveal(
      new Request(`http://localhost:8080/api/rounds/${started.round.id}/reveal`, {
        method: "POST",
      }),
      { params: Promise.resolve({ roundId: String(started.round.id) }) }
    );
    const revealed = await revealRes.json();
    expect(revealed.xrayEntries.some((e: { tables: string[] }) => e.tables.includes("players"))).toBe(
      true
    );
  });

  test("Database X-Ray telemetry strictly masks unrevealed secret Word letters while a Round is in_progress", async () => {
    await seedWordBank([{ word: "ELEPHANT", category: "Animals" }]);

    const playerRes = await postPlayer(
      new Request("http://localhost:8080/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Maya" }),
      })
    );
    const { player } = await playerRes.json();

    const roundRes = await postRound(
      new Request("http://localhost:8080/api/rounds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId: player.id }),
      })
    );
    const started = await roundRes.json();
    expect(JSON.stringify(started.xrayEntries)).not.toContain("ELEPHANT");
    expect(JSON.stringify(started.xrayEntries)).not.toContain("LEPHANT");

    const hitRes = await postGuess(
      new Request(`http://localhost:8080/api/rounds/${started.round.id}/guesses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ letter: "E" }),
      }),
      { params: Promise.resolve({ roundId: String(started.round.id) }) }
    );
    const hitBody = await hitRes.json();
    expect(hitBody.round.status).toBe("in_progress");
    expect(JSON.stringify(hitBody.xrayEntries)).not.toContain("ELEPHANT");
    expect(JSON.stringify(hitBody.xrayEntries)).not.toContain("LEPHANT");
  });
});
