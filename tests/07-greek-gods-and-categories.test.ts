import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { POST as postMatchAction } from "@/app/api/matches/[matchId]/route";
import { POST as postMatch } from "@/app/api/matches/route";
import { GET as getPlayerBadges } from "@/app/api/players/[playerId]/badges/route";
import { POST as postPlayer } from "@/app/api/players/route";
import { POST as postRound } from "@/app/api/rounds/route";
import { POST as postGuess } from "@/app/api/rounds/[roundId]/guesses/route";
import { POST as postReveal } from "@/app/api/rounds/[roundId]/reveal/route";
import { POST as postWord } from "@/app/api/words/route";
import { getPool } from "@/server/db/pool";
import { seedWordBank } from "@/server/db/seed";
import { STARTER_WORDS } from "@/server/db/starter-words";
import {
  clearTestTables,
  setupTestDatabase,
  teardownTestDatabase,
} from "./helpers/test-db";

const HOUSEHOLD = "33333333-3333-4333-8333-333333333333";

function req(url: string, method: string, body?: unknown): Request {
  const headers: Record<string, string> = {
    "x-test-household-id": HOUSEHOLD,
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

async function createPlayer(name: string) {
  const res = await postPlayer(
    req("http://localhost:8080/api/players", "POST", { name })
  );
  return (await res.json()).player;
}

async function playSoloRound(
  playerId: number,
  secretWord: string,
  options?: {
    wrongCount?: number;
    backdateStartSeconds?: number;
  }
) {
  const rRes = await postRound(
    req("http://localhost:8080/api/rounds", "POST", { playerId })
  );
  const { round } = await rRes.json();

  if (options?.backdateStartSeconds) {
    const pool = getPool();
    await pool.query(
      `UPDATE rounds SET started_at = NOW() - ($1::int * INTERVAL '1 second') WHERE id = $2`,
      [options.backdateStartSeconds, round.id]
    );
  }

  const wrongLetters = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].filter(
    (ch) => !secretWord.includes(ch)
  );
  const targetWrong = options?.wrongCount ?? 0;

  let lastBody: Record<string, unknown> = {};
  let autoHintedLetter: string | null = null;
  for (let i = 0; i < targetWrong; i++) {
    const gRes = await postGuess(
      req(
        `http://localhost:8080/api/rounds/${round.id}/guesses`,
        "POST",
        { letter: wrongLetters[i] }
      ),
      { params: Promise.resolve({ roundId: String(round.id) }) }
    );
    lastBody = await gRes.json();
    if (typeof lastBody.autoHintLetter === "string") {
      autoHintedLetter = lastBody.autoHintLetter;
    }
  }

  if (targetWrong >= 6) {
    return lastBody;
  }

  const needed = Array.from(new Set([...secretWord])).filter(
    (ch) => ch !== autoHintedLetter
  );
  for (const ch of needed) {
    const gRes = await postGuess(
      req(
        `http://localhost:8080/api/rounds/${round.id}/guesses`,
        "POST",
        { letter: ch }
      ),
      { params: Promise.resolve({ roundId: String(round.id) }) }
    );
    lastBody = await gRes.json();
  }
  return lastBody;
}

async function getUnlockedBadgeIds(playerId: number): Promise<string[]> {
  const res = await getPlayerBadges(
    req(`http://localhost:8080/api/players/${playerId}/badges`, "GET"),
    { params: Promise.resolve({ playerId: String(playerId) }) }
  );
  const data = await res.json();
  return (data.unlockedBadges as Array<{ badgeId: string }>).map(
    (b) => b.badgeId
  );
}

describe("07: 12 Greek Gods Achievement Badges, Winter & Mythology Categories, & Credited Words", () => {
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

  test("curated STARTER_WORDS includes 128 valid 5-10 letter Words across 8 Categories including Winter and Mythology", async () => {
    const categories = new Set(STARTER_WORDS.map((w) => w.category));
    expect(categories.has("Winter")).toBe(true);
    expect(categories.has("Mythology")).toBe(true);
    expect(STARTER_WORDS).toHaveLength(128);

    const winterWords = STARTER_WORDS.filter((w) => w.category === "Winter");
    const mythWords = STARTER_WORDS.filter((w) => w.category === "Mythology");
    expect(winterWords).toHaveLength(16);
    expect(mythWords).toHaveLength(16);

    for (const entry of [...winterWords, ...mythWords]) {
      expect(entry.word).toMatch(/^[A-Z]{5,10}$/);
    }

    const seeded = await seedWordBank();
    expect(seeded).toBe(128);
  });

  test("unlocks Athena (0 misses), Hermes (<=30s vs >30s), Ares (5 misses), Aphrodite (Auto-Hint), Dionysus (comeback after loss), Apollo (3-win streak reset by loss), and Hephaestus (+ Add Word)", async () => {
    await seedWordBank([{ word: "PLANET", category: "Space" }]);

    // 1. Slow (>30s) 1-miss win -> unlocks Day 1 ONLY (neither Athena nor Hermes!)
    const slowPlayer = await createPlayer("Slowpoke");
    const slowWin = await playSoloRound(slowPlayer.id, "PLANET", {
      wrongCount: 1,
      backdateStartSeconds: 45,
    });
    const slowUnlocked = (
      slowWin.newlyUnlockedBadges as Array<{ id: string }>
    ).map((b) => b.id);
    expect(slowUnlocked).toEqual(["christmas-01-partridge"]);

    // 2. Fast (<=30s) 0-miss first win -> simultaneously unlocks Day 1 + Athena + Hermes!
    const aella = await createPlayer("Aella");
    const fastFlawless = await playSoloRound(aella.id, "PLANET", {
      wrongCount: 0,
    });
    const simultaneousIds = (
      fastFlawless.newlyUnlockedBadges as Array<{ id: string }>
    ).map((b) => b.id);
    expect(simultaneousIds).toEqual(
      expect.arrayContaining([
        "christmas-01-partridge",
        "god-athena",
        "god-hermes",
      ])
    );
    expect(simultaneousIds).not.toContain("god-dionysus");

    // 3. Win #2 with 5 wrong guesses (also triggers Auto-Hint at 3 misses!) -> unlocks Day 2 + Ares + Aphrodite (streak = 2, no Apollo yet)
    const clutchWin = await playSoloRound(aella.id, "PLANET", {
      wrongCount: 5,
    });
    const clutchIds = (
      clutchWin.newlyUnlockedBadges as Array<{ id: string }>
    ).map((b) => b.id);
    expect(clutchIds).toEqual(
      expect.arrayContaining(["god-ares", "god-aphrodite"])
    );
    expect(clutchIds).not.toContain("god-apollo");

    // 4. Lose a Round -> breaks Apollo streak!
    await playSoloRound(aella.id, "PLANET", { wrongCount: 6 });

    // 5. Win immediately after that loss -> unlocks Dionysus (comeback!), streak = 1 so NO Apollo yet!
    const comebackWin = await playSoloRound(aella.id, "PLANET", {
      wrongCount: 1,
    });
    const comebackIds = (
      comebackWin.newlyUnlockedBadges as Array<{ id: string }>
    ).map((b) => b.id);
    expect(comebackIds).toContain("god-dionysus");
    expect(comebackIds).not.toContain("god-apollo");

    // 6. Two more wins in a row -> reaches 3 consecutive wins -> unlocks Apollo!
    const streak2 = await playSoloRound(aella.id, "PLANET", { wrongCount: 1 });
    expect(
      (streak2.newlyUnlockedBadges as Array<{ id: string }>).map((b) => b.id)
    ).not.toContain("god-apollo");

    const streak3 = await playSoloRound(aella.id, "PLANET", { wrongCount: 1 });
    expect(
      (streak3.newlyUnlockedBadges as Array<{ id: string }>).map((b) => b.id)
    ).toContain("god-apollo");

    // 7. Add custom Word credited to Player -> unlocks Hephaestus!
    const wordRes = await postWord(
      req("http://localhost:8080/api/words", "POST", {
        word: "SNOWDRIFT",
        category: "Winter",
        playerId: aella.id,
      })
    );
    expect(wordRes.status).toBe(201);
    const wordData = await wordRes.json();
    expect(
      (wordData.newlyUnlockedBadges as Array<{ id: string }>).map((b) => b.id)
    ).toContain("god-hephaestus");
  });

  test("unlocks Zeus (3 Hard Tier-3 wins), Poseidon (3 Ocean), Demeter (3 Nature+Food), Artemis (3 Animals), and Hera (Multiplayer winner with >0 points)", async () => {
    const meara = await createPlayer("Meara");
    const friend = await createPlayer("Leo");

    // Seed 1 Hard Ocean word: JELLYFISH (9 letters = Tier 3 + Ocean!)
    await seedWordBank([{ word: "JELLYFISH", category: "Ocean" }]);

    // Launch Hard solo Match for Meara and win 3 Hard Ocean Rounds -> unlocks BOTH Zeus & Poseidon on Round 3!
    const hardMatchRes = await postMatch(
      req("http://localhost:8080/api/matches", "POST", {
        mode: "single",
        playerIds: [meara.id],
        difficultyPlan: "tier_3",
      })
    );
    let currentMatch = (await hardMatchRes.json()).match;

    for (let r = 1; r <= 3; r++) {
      let lastGuess: Record<string, unknown> = {};
      for (const ch of Array.from(new Set([..."JELLYFISH"]))) {
        const gRes = await postGuess(
          req(
            `http://localhost:8080/api/rounds/${currentMatch.activeRound.id}/guesses`,
            "POST",
            { letter: ch }
          ),
          { params: Promise.resolve({ roundId: String(currentMatch.activeRound.id) }) }
        );
        lastGuess = await gRes.json();
      }
      const unlockedIds = (
        lastGuess.newlyUnlockedBadges as Array<{ id: string }>
      ).map((b) => b.id);

      if (r < 3) {
        expect(unlockedIds).not.toContain("god-zeus");
        expect(unlockedIds).not.toContain("god-poseidon");
        const adv = await postMatchAction(
          req(`http://localhost:8080/api/matches/${currentMatch.id}`, "POST", {
            difficultyTier: 3,
          }),
          { params: Promise.resolve({ matchId: String(currentMatch.id) }) }
        );
        currentMatch = (await adv.json()).match;
      } else {
        expect(unlockedIds).toEqual(
          expect.arrayContaining(["god-zeus", "god-poseidon"])
        );
      }
    }

    // Demeter: 2 Nature + 1 Food = 3 combined!
    await clearTestTables({ seedWords: false });
    const demeterPlayer = await createPlayer("DemeterKid");
    await seedWordBank([{ word: "FOREST", category: "Nature" }]);
    await playSoloRound(demeterPlayer.id, "FOREST");
    await playSoloRound(demeterPlayer.id, "FOREST");
    expect(await getUnlockedBadgeIds(demeterPlayer.id)).not.toContain(
      "god-demeter"
    );

    await clearTestTables({ seedWords: false });
    // Re-test on same player across Nature + Food in one continuous DB state:
    const natureFoodKid = await createPlayer("HarvestKid");
    await seedWordBank([{ word: "FOREST", category: "Nature" }]);
    await playSoloRound(natureFoodKid.id, "FOREST");
    await playSoloRound(natureFoodKid.id, "FOREST");
    const pool = getPool();
    await pool.query(`UPDATE words SET category = 'Food' WHERE word = 'FOREST'`);
    const thirdHarvest = await playSoloRound(natureFoodKid.id, "FOREST");
    expect(
      (thirdHarvest.newlyUnlockedBadges as Array<{ id: string }>).map(
        (b) => b.id
      )
    ).toContain("god-demeter");

    // Artemis: 3 Animals Rounds won on a fresh Player!
    await clearTestTables({ seedWords: false });
    const artemisKid = await createPlayer("ArtemisKid");
    await seedWordBank([{ word: "RABBIT", category: "Animals" }]);
    const animal1 = await playSoloRound(artemisKid.id, "RABBIT");
    expect(
      (animal1.newlyUnlockedBadges as Array<{ id: string }>).map((b) => b.id)
    ).not.toContain("god-artemis");
    await playSoloRound(artemisKid.id, "RABBIT");
    const thirdAnimal = await playSoloRound(artemisKid.id, "RABBIT");
    expect(
      (thirdAnimal.newlyUnlockedBadges as Array<{ id: string }>).map(
        (b) => b.id
      )
    ).toContain("god-artemis");

    // Hera: Multiplayer Match winner (>0 points) unlocks Hera, loser does NOT, and 0-point Multiplayer Match unlocks Hera for NOBODY!
    const p1 = await createPlayer("ChampAella");
    const p2 = await createPlayer("RunnerUp");

    // First: 0-point Multiplayer Match finished via reveal -> nobody gets Hera
    const zeroMatchRes = await postMatch(
      req("http://localhost:8080/api/matches", "POST", {
        mode: "multiplayer",
        playerIds: [p1.id, p2.id],
        difficultyPlan: "tier_1",
      })
    );
    let zeroMatch = (await zeroMatchRes.json()).match;
    await postReveal(
      req(
        `http://localhost:8080/api/rounds/${zeroMatch.activeRound.id}/reveal`,
        "POST"
      ),
      { params: Promise.resolve({ roundId: String(zeroMatch.activeRound.id) }) }
    );
    const finishZero = await postMatchAction(
      req(`http://localhost:8080/api/matches/${zeroMatch.id}`, "POST", {
        action: "finish",
      }),
      { params: Promise.resolve({ matchId: String(zeroMatch.id) }) }
    );
    const finishZeroBody = await finishZero.json();
    expect(finishZeroBody.newlyUnlockedBadges ?? []).toHaveLength(0);
    expect(await getUnlockedBadgeIds(p1.id)).not.toContain("god-hera");

    // Second: p1 wins Round 1 of Multiplayer Match, then Match finishes -> p1 unlocks Hera, p2 does NOT!
    const winMatchRes = await postMatch(
      req("http://localhost:8080/api/matches", "POST", {
        mode: "multiplayer",
        playerIds: [p1.id, p2.id],
        difficultyPlan: "tier_1",
      })
    );
    const winMatch = (await winMatchRes.json()).match;
    for (const ch of [..."RABBIT"]) {
      await postGuess(
        req(
          `http://localhost:8080/api/rounds/${winMatch.activeRound.id}/guesses`,
          "POST",
          { letter: ch }
        ),
        { params: Promise.resolve({ roundId: String(winMatch.activeRound.id) }) }
      );
    }

    const finishWin = await postMatchAction(
      req(`http://localhost:8080/api/matches/${winMatch.id}`, "POST", {
        action: "finish",
      }),
      { params: Promise.resolve({ matchId: String(winMatch.id) }) }
    );
    const finishWinBody = await finishWin.json();
    expect(
      (finishWinBody.newlyUnlockedBadges as Array<{ id: string }>).map(
        (b) => b.id
      )
    ).toContain("god-hera");
    expect(finishWinBody.unlockedWinnerPlayerIds).toEqual([p1.id]);
    expect(await getUnlockedBadgeIds(p1.id)).toContain("god-hera");
    expect(await getUnlockedBadgeIds(p2.id)).not.toContain("god-hera");

    // Tied Multiplayer Match where p1 ALREADY owns Hera and p2 newly unlocks Hera -> unlockedWinnerPlayerIds credits ONLY p2!
    const tieMatchRes = await postMatch(
      req("http://localhost:8080/api/matches", "POST", {
        mode: "multiplayer",
        playerIds: [p1.id, p2.id],
        difficultyPlan: "tier_1",
      })
    );
    let tieMatch = (await tieMatchRes.json()).match;
    for (const ch of [..."RABBIT"]) {
      await postGuess(
        req(
          `http://localhost:8080/api/rounds/${tieMatch.activeRound.id}/guesses`,
          "POST",
          { letter: ch }
        ),
        { params: Promise.resolve({ roundId: String(tieMatch.activeRound.id) }) }
      );
    }
    tieMatch = (
      await (
        await postMatchAction(
          req(`http://localhost:8080/api/matches/${tieMatch.id}`, "POST", {}),
          { params: Promise.resolve({ matchId: String(tieMatch.id) }) }
        )
      ).json()
    ).match;
    for (const ch of [..."RABBIT"]) {
      await postGuess(
        req(
          `http://localhost:8080/api/rounds/${tieMatch.activeRound.id}/guesses`,
          "POST",
          { letter: ch }
        ),
        { params: Promise.resolve({ roundId: String(tieMatch.activeRound.id) }) }
      );
    }
    const finishTieBody = await (
      await postMatchAction(
        req(`http://localhost:8080/api/matches/${tieMatch.id}`, "POST", {
          action: "finish",
        }),
        { params: Promise.resolve({ matchId: String(tieMatch.id) }) }
      )
    ).json();
    expect(finishTieBody.match.winnerPlayerIds).toEqual([p1.id, p2.id]);
    expect(finishTieBody.unlockedWinnerPlayerIds).toEqual([p2.id]);
    expect(await getUnlockedBadgeIds(p2.id)).toContain("god-hera");
    void friend;
  });
});
