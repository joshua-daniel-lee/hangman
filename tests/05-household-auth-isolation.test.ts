import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { GET as getAuthSession } from "@/app/api/auth/session/route";
import {
  GET as getLatestMatch,
  POST as postMatch,
} from "@/app/api/matches/route";
import {
  GET as getMatchById,
  POST as postMatchAction,
} from "@/app/api/matches/[matchId]/route";
import {
  GET as getPlayers,
  POST as postPlayer,
} from "@/app/api/players/route";
import { POST as postRound } from "@/app/api/rounds/route";
import { POST as postGuess } from "@/app/api/rounds/[roundId]/guesses/route";
import { POST as postWord } from "@/app/api/words/route";
import { seedWordBank } from "@/server/db/seed";
import {
  clearTestTables,
  setupTestDatabase,
  teardownTestDatabase,
} from "./helpers/test-db";

const HOUSEHOLD_A = "11111111-1111-4111-8111-111111111111";
const HOUSEHOLD_B = "22222222-2222-4222-8222-222222222222";

function jsonReq(
  url: string,
  method: string,
  body?: unknown,
  householdId?: string
): Request {
  const headers: Record<string, string> = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (householdId) {
    headers["x-test-household-id"] = householdId;
  }
  return new Request(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

describe("05: Supabase Household Auth enforcement, DEV_AUTH_BYPASS safety, & Household isolation", () => {
  beforeAll(async () => {
    await setupTestDatabase({ seedWords: false });
  });

  beforeEach(async () => {
    delete process.env.DEV_AUTH_BYPASS;
    delete process.env.VERCEL;
    await clearTestTables({ seedWords: false });
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  test("rejects unauthenticated requests with 401 when DEV_AUTH_BYPASS is disabled and refuses bypass on Vercel/production", async () => {
    process.env.DEV_AUTH_BYPASS = "false";

    const sessionRes = await getAuthSession(
      jsonReq("http://localhost:8080/api/auth/session", "GET")
    );
    expect(sessionRes.status).toBe(200);
    expect(await sessionRes.json()).toMatchObject({
      authenticated: false,
      user: null,
    });

    const playersGet = await getPlayers(
      jsonReq("http://localhost:8080/api/players", "GET")
    );
    expect(playersGet.status).toBe(401);

    const playersPost = await postPlayer(
      jsonReq("http://localhost:8080/api/players", "POST", { name: "Aella" })
    );
    expect(playersPost.status).toBe(401);

    const matchesPost = await postMatch(
      jsonReq("http://localhost:8080/api/matches", "POST", {
        mode: "single",
        playerIds: [1],
      })
    );
    expect(matchesPost.status).toBe(401);

    const wordsPost = await postWord(
      jsonReq("http://localhost:8080/api/words", "POST", {
        word: "SNOWFLAKE",
        category: "Winter",
      })
    );
    expect(wordsPost.status).toBe(401);

    // Even if someone mistakenly sets DEV_AUTH_BYPASS=true on Vercel or NODE_ENV=production, bypass MUST NOT activate
    process.env.DEV_AUTH_BYPASS = "true";
    process.env.VERCEL = "1";

    const vercelBlocked = await postPlayer(
      jsonReq(
        "http://localhost:8080/api/players",
        "POST",
        { name: "Aella" },
        HOUSEHOLD_A
      )
    );
    expect(vercelBlocked.status).toBe(401);

    delete process.env.VERCEL;
    const originalNodeEnv = process.env.NODE_ENV;
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    try {
      const prodBlocked = await postPlayer(
        jsonReq(
          "http://localhost:8080/api/players",
          "POST",
          { name: "Aella" },
          HOUSEHOLD_A
        )
      );
      expect(prodBlocked.status).toBe(401);
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV =
        originalNodeEnv;
    }
  });

  test("isolates Players, Scoreboards, and concurrent active Matches across separate Households", async () => {
    await seedWordBank();

    // Both Household A and Household B can create a kid Player named "Aella" without collision!
    const createARes = await postPlayer(
      jsonReq(
        "http://localhost:8080/api/players",
        "POST",
        { name: "aella", avatar: "owl" },
        HOUSEHOLD_A
      )
    );
    expect(createARes.status).toBe(200);
    const { player: aellaA } = await createARes.json();

    const createBRes = await postPlayer(
      jsonReq(
        "http://localhost:8080/api/players",
        "POST",
        { name: "aella", avatar: "penguin" },
        HOUSEHOLD_B
      )
    );
    expect(createBRes.status).toBe(200);
    const { player: aellaB } = await createBRes.json();

    expect(aellaA.id).not.toBe(aellaB.id);
    expect(aellaA.name).toBe("Aella");
    expect(aellaB.name).toBe("Aella");
    expect(aellaA.avatar).toBe("owl");
    expect(aellaB.avatar).toBe("penguin");

    // Launch an active Match in Household A
    const matchARes = await postMatch(
      jsonReq(
        "http://localhost:8080/api/matches",
        "POST",
        { mode: "single", playerIds: [aellaA.id], difficultyPlan: "tier_1" },
        HOUSEHOLD_A
      )
    );
    expect(matchARes.status).toBe(201);
    const { match: matchA } = await matchARes.json();

    // Household B launching its own Match does NOT close Household A's in-progress Match!
    const matchBRes = await postMatch(
      jsonReq(
        "http://localhost:8080/api/matches",
        "POST",
        { mode: "single", playerIds: [aellaB.id], difficultyPlan: "tier_2" },
        HOUSEHOLD_B
      )
    );
    expect(matchBRes.status).toBe(201);
    const { match: matchB } = await matchBRes.json();

    const latestA = await (
      await getLatestMatch(
        jsonReq("http://localhost:8080/api/matches", "GET", undefined, HOUSEHOLD_A)
      )
    ).json();
    const latestB = await (
      await getLatestMatch(
        jsonReq("http://localhost:8080/api/matches", "GET", undefined, HOUSEHOLD_B)
      )
    ).json();

    expect(latestA.match.id).toBe(matchA.id);
    expect(latestA.match.status).toBe("in_progress");
    expect(latestB.match.id).toBe(matchB.id);
    expect(latestB.match.status).toBe("in_progress");

    // Cross-Household access to Match or Round is rejected
    const crossMatchGet = await getMatchById(
      jsonReq(
        `http://localhost:8080/api/matches/${matchA.id}`,
        "GET",
        undefined,
        HOUSEHOLD_B
      ),
      { params: Promise.resolve({ matchId: String(matchA.id) }) }
    );
    expect(crossMatchGet.status).toBe(404);

    const crossMatchFinish = await postMatchAction(
      jsonReq(
        `http://localhost:8080/api/matches/${matchA.id}`,
        "POST",
        { action: "finish" },
        HOUSEHOLD_B
      ),
      { params: Promise.resolve({ matchId: String(matchA.id) }) }
    );
    expect(crossMatchFinish.status).toBe(400);

    const crossGuess = await postGuess(
      jsonReq(
        `http://localhost:8080/api/rounds/${matchA.activeRound.id}/guesses`,
        "POST",
        { letter: "A" },
        HOUSEHOLD_B
      ),
      { params: Promise.resolve({ roundId: String(matchA.activeRound.id) }) }
    );
    expect(crossGuess.status).toBe(400);

    // Scoreboards only list each Household's own Players
    const boardA = await (
      await getPlayers(
        jsonReq("http://localhost:8080/api/players", "GET", undefined, HOUSEHOLD_A)
      )
    ).json();
    expect(boardA.scoreboard).toHaveLength(1);
    expect(boardA.scoreboard[0].id).toBe(aellaA.id);
  });

  test("keeps custom + Add Word entries strictly private per Household while sharing starter Words", async () => {
    const { player: aellaA } = await (
      await postPlayer(
        jsonReq(
          "http://localhost:8080/api/players",
          "POST",
          { name: "Aella" },
          HOUSEHOLD_A
        )
      )
    ).json();

    const { player: mearaB } = await (
      await postPlayer(
        jsonReq(
          "http://localhost:8080/api/players",
          "POST",
          { name: "Meara" },
          HOUSEHOLD_B
        )
      )
    ).json();

    // Household A adds a private custom Word (with zero global starter words seeded yet)
    const addA = await postWord(
      jsonReq(
        "http://localhost:8080/api/words",
        "POST",
        { word: "SNOWBERRY", category: "Winter", playerId: aellaA.id },
        HOUSEHOLD_A
      )
    );
    expect(addA.status).toBe(201);

    // Household B has an empty Word Bank because Household A's custom word is private!
    const roundBEmpty = await postRound(
      jsonReq(
        "http://localhost:8080/api/rounds",
        "POST",
        { playerId: mearaB.id },
        HOUSEHOLD_B
      )
    );
    expect(roundBEmpty.status).toBe(400);
    expect((await roundBEmpty.json()).error).toMatch(/Word Bank is currently empty/i);

    // Household B CAN add the exact same custom Word independently to its own Word Bank!
    const addB = await postWord(
      jsonReq(
        "http://localhost:8080/api/words",
        "POST",
        { word: "SNOWBERRY", category: "Winter", playerId: mearaB.id },
        HOUSEHOLD_B
      )
    );
    expect(addB.status).toBe(201);

    // Duplicate inside the SAME Household is still rejected cleanly
    const dupB = await postWord(
      jsonReq(
        "http://localhost:8080/api/words",
        "POST",
        { word: "SNOWBERRY", category: "Winter", playerId: mearaB.id },
        HOUSEHOLD_B
      )
    );
    expect(dupB.status).toBe(400);
  });
});
