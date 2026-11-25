import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { GET, POST } from "@/app/api/players/route";
import {
  clearTestTables,
  setupTestDatabase,
  teardownTestDatabase,
} from "./helpers/test-db";

describe("01: Player picker & family Scoreboard seam", () => {
  beforeAll(async () => {
    await setupTestDatabase({ seedWords: false });
  });

  beforeEach(async () => {
    await clearTestTables({ seedWords: false });
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  test("new Player can join with a display name and appears on the Scoreboard", async () => {
    const createRes = await POST(
      new Request("http://localhost:8080/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "  Maya  " }),
      })
    );
    expect(createRes.status).toBe(200);
    const created = await createRes.json();

    expect(created.player).toMatchObject({
      name: "Maya",
      score: 0,
      wins: 0,
      roundsPlayed: 0,
    });
    expect(created.isNewPlayer).toBe(true);

    const listRes = await GET();
    expect(listRes.status).toBe(200);
    const listed = await listRes.json();
    expect(listed.scoreboard).toHaveLength(1);
    expect(listed.scoreboard[0].name).toBe("Maya");
  });

  test("existing Player is matched case-insensitively while preserving original capitalization", async () => {
    const firstRes = await POST(
      new Request("http://localhost:8080/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Maya" }),
      })
    );
    const first = await firstRes.json();

    const secondRes = await POST(
      new Request("http://localhost:8080/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "mAyA" }),
      })
    );
    expect(secondRes.status).toBe(200);
    const second = await secondRes.json();

    expect(second.isNewPlayer).toBe(false);
    expect(second.player.id).toBe(first.player.id);
    expect(second.player.name).toBe("Maya");
    expect(second.scoreboard).toHaveLength(1);
  });

  test("invalid Player display names (empty, >20 chars, or containing punctuation) are rejected with friendly messages", async () => {
    for (const badName of ["   ", "A".repeat(21), "Maya!", "Don't"]) {
      const res = await POST(
        new Request("http://localhost:8080/api/players", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: badName }),
        })
      );
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(typeof body.error).toBe("string");
      expect(body.error.length).toBeGreaterThan(5);
    }
  });
});
