import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { GET as getMatchById } from "@/app/api/matches/[matchId]/route";
import { POST as postMatch } from "@/app/api/matches/route";
import {
  GET as getPlayerBadges,
  PATCH as patchPlayerBadges,
} from "@/app/api/players/[playerId]/badges/route";
import { POST as postPlayer } from "@/app/api/players/route";
import { POST as postRound } from "@/app/api/rounds/route";
import { POST as postGuess } from "@/app/api/rounds/[roundId]/guesses/route";
import { seedWordBank } from "@/server/db/seed";
import {
  clearTestTables,
  setupTestDatabase,
  teardownTestDatabase,
} from "./helpers/test-db";

const HOUSEHOLD_A = "11111111-1111-4111-8111-111111111111";
const HOUSEHOLD_B = "22222222-2222-4222-8222-222222222222";

function req(
  url: string,
  method: string,
  body?: unknown,
  householdId: string = HOUSEHOLD_A
): Request {
  const headers: Record<string, string> = {
    "x-test-household-id": householdId,
  };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  return new Request(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

async function winOneRound(playerId: number, secretWord: string) {
  const startRes = await postRound(
    req("http://localhost:8080/api/rounds", "POST", { playerId })
  );
  expect(startRes.status).toBe(200);
  const { round } = await startRes.json();

  // Introduce 1 safe miss first so we isolate Christmas ladder from 0-miss Athena later
  const nonWordLetter = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].find(
    (ch) => !secretWord.includes(ch)
  )!;
  await postGuess(
    req(
      `http://localhost:8080/api/rounds/${round.id}/guesses`,
      "POST",
      { letter: nonWordLetter }
    ),
    { params: Promise.resolve({ roundId: String(round.id) }) }
  );

  const uniqueLetters = Array.from(new Set([...secretWord]));
  let finalGuessBody: Record<string, unknown> = {};
  for (const ch of uniqueLetters) {
    const gRes = await postGuess(
      req(
        `http://localhost:8080/api/rounds/${round.id}/guesses`,
        "POST",
        { letter: ch }
      ),
      { params: Promise.resolve({ roundId: String(round.id) }) }
    );
    expect(gRes.status).toBe(200);
    finalGuessBody = await gRes.json();
  }
  return finalGuessBody;
}

describe("06: 12 Days of Christmas Badges (Career Wins 1-12), Trophy Case, & Pinned Showcase Badge", () => {
  beforeAll(async () => {
    await setupTestDatabase({ seedWords: false });
  });

  beforeEach(async () => {
    delete process.env.DEV_AUTH_BYPASS;
    await clearTestTables({ seedWords: false });
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  test("unlocks Days 1 through 12 sequentially across Career Wins 1..12 with zero duplicates on Win 13", async () => {
    await seedWordBank([{ word: "PLANET", category: "Space" }]);

    const pRes = await postPlayer(
      req("http://localhost:8080/api/players", "POST", {
        name: "Aella",
        avatar: "owl",
      })
    );
    const { player } = await pRes.json();
    expect(player.badgeCount).toBe(0);
    expect(player.pinnedBadgeId).toBeNull();

    const expectedChristmasIds = [
      "christmas-01-partridge",
      "christmas-02-turtle-doves",
      "christmas-03-french-hens",
      "christmas-04-calling-birds",
      "christmas-05-golden-rings",
      "christmas-06-geese-a-laying",
      "christmas-07-swans-a-swimming",
      "christmas-08-maids-a-milking",
      "christmas-09-ladies-dancing",
      "christmas-10-lords-a-leaping",
      "christmas-11-pipers-piping",
      "christmas-12-drummers-drumming",
    ];

    for (let winNum = 1; winNum <= 12; winNum++) {
      const outcome = await winOneRound(player.id, "PLANET");
      const newlyIds = (
        outcome.newlyUnlockedBadges as Array<{ id: string }>
      ).map((b) => b.id);
      expect(newlyIds).toContain(expectedChristmasIds[winNum - 1]);
    }

    // 13th career win does NOT re-unlock any Christmas badge
    const win13 = await winOneRound(player.id, "PLANET");
    const win13Christmas = (
      win13.newlyUnlockedBadges as Array<{ id: string }>
    ).filter((b) => b.id.startsWith("christmas-"));
    expect(win13Christmas).toHaveLength(0);

    const trophyRes = await getPlayerBadges(
      req(`http://localhost:8080/api/players/${player.id}/badges`, "GET"),
      { params: Promise.resolve({ playerId: String(player.id) }) }
    );
    expect(trophyRes.status).toBe(200);
    const trophy = await trophyRes.json();
    const unlockedChristmas = (
      trophy.unlockedBadges as Array<{ badgeId: string }>
    )
      .map((u) => u.badgeId)
      .filter((id) => id.startsWith("christmas-"));
    expect(unlockedChristmas).toEqual(expectedChristmasIds);
    expect(trophy.player.badgeCount).toBeGreaterThanOrEqual(12);
  });

  test("pins and unpins an earned Badge, surfaces pinnedBadgeId on Scoreboard and Match participants, and blocks unearned or cross-Household pins", async () => {
    await seedWordBank([{ word: "PLANET", category: "Space" }]);

    const { player: meara } = await (
      await postPlayer(
        req("http://localhost:8080/api/players", "POST", {
          name: "Meara",
          avatar: "panda",
        })
      )
    ).json();

    // Reject pinning an unearned badge
    const unearnedPin = await patchPlayerBadges(
      req(
        `http://localhost:8080/api/players/${meara.id}/badges`,
        "PATCH",
        { pinnedBadgeId: "christmas-05-golden-rings" }
      ),
      { params: Promise.resolve({ playerId: String(meara.id) }) }
    );
    expect(unearnedPin.status).toBe(400);

    // Earn Day 1 badge
    await winOneRound(meara.id, "PLANET");

    // Pin Day 1 badge
    const pinRes = await patchPlayerBadges(
      req(
        `http://localhost:8080/api/players/${meara.id}/badges`,
        "PATCH",
        { pinnedBadgeId: "christmas-01-partridge" }
      ),
      { params: Promise.resolve({ playerId: String(meara.id) }) }
    );
    expect(pinRes.status).toBe(200);
    const pinnedBody = await pinRes.json();
    expect(pinnedBody.player.pinnedBadgeId).toBe("christmas-01-partridge");
    expect(pinnedBody.scoreboard[0].pinnedBadgeId).toBe(
      "christmas-01-partridge"
    );

    // Active Match participant view also includes pinnedBadgeId
    const matchCreate = await postMatch(
      req("http://localhost:8080/api/matches", "POST", {
        mode: "single",
        playerIds: [meara.id],
      })
    );
    const { match } = await matchCreate.json();
    const loadedMatch = await (
      await getMatchById(
        req(`http://localhost:8080/api/matches/${match.id}`, "GET"),
        { params: Promise.resolve({ matchId: String(match.id) }) }
      )
    ).json();
    expect(loadedMatch.match.currentPlayer.pinnedBadgeId).toBe(
      "christmas-01-partridge"
    );

    // Cross-Household read/pin is blocked
    const crossGet = await getPlayerBadges(
      req(
        `http://localhost:8080/api/players/${meara.id}/badges`,
        "GET",
        undefined,
        HOUSEHOLD_B
      ),
      { params: Promise.resolve({ playerId: String(meara.id) }) }
    );
    expect(crossGet.status).toBe(404);

    const crossPatch = await patchPlayerBadges(
      req(
        `http://localhost:8080/api/players/${meara.id}/badges`,
        "PATCH",
        { pinnedBadgeId: null },
        HOUSEHOLD_B
      ),
      { params: Promise.resolve({ playerId: String(meara.id) }) }
    );
    expect(crossPatch.status).toBe(404);

    // Unpin back to null
    const unpinRes = await patchPlayerBadges(
      req(
        `http://localhost:8080/api/players/${meara.id}/badges`,
        "PATCH",
        { pinnedBadgeId: null }
      ),
      { params: Promise.resolve({ playerId: String(meara.id) }) }
    );
    expect(unpinRes.status).toBe(200);
    expect((await unpinRes.json()).player.pinnedBadgeId).toBeNull();
  });
});
