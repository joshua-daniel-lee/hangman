import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { GET, POST } from "@/app/api/players/route";
import { getPool } from "@/server/db/pool";
import {
  clearTestTables,
  setupTestDatabase,
  teardownTestDatabase,
} from "./helpers/test-db";

describe("v2 01: Auto-capitalized Players, Animal Avatars, & pure game payloads", () => {
  beforeAll(async () => {
    await setupTestDatabase({ seedWords: false });
  });

  beforeEach(async () => {
    await clearTestTables({ seedWords: false });
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  test("database trigger auto-capitalizes Player names via API and raw SQL while persisting Animal Avatars", async () => {
    const createRes = await POST(
      new Request("http://localhost:8080/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "  uncle   josh  ", avatar: "fox" }),
      })
    );
    expect(createRes.status).toBe(200);
    const created = await createRes.json();

    expect(created.player).toMatchObject({
      name: "Uncle Josh",
      avatar: "fox",
      score: 0,
      wins: 0,
      roundsPlayed: 0,
    });
    expect(created.isNewPlayer).toBe(true);
    // Pure game API: no developer SQL telemetry or Pseudocode recipe IDs
    expect(created.xrayEntries).toBeUndefined();
    expect(created.activeRecipeId).toBeUndefined();

    // Direct PostgreSQL INSERT & UPDATE also auto-capitalize via trigger!
    const pool = getPool();
    const rawInsert = await pool.query<{ name: string; avatar: string }>(
      `INSERT INTO players (name, avatar) VALUES ('  mAYA   lEE ', 'koala') RETURNING name, avatar`
    );
    expect(rawInsert.rows[0]).toEqual({ name: "Maya Lee", avatar: "koala" });

    const listRes = await GET();
    const listed = await listRes.json();
    expect(listed.xrayEntries).toBeUndefined();
    expect(listed.scoreboard.map((p: { name: string; avatar: string }) => [p.name, p.avatar])).toEqual([
      ["Maya Lee", "koala"],
      ["Uncle Josh", "fox"],
    ]);
  });

  test("existing Player matched case-insensitively keeps saved Animal Avatar by default and can switch Animal Avatars", async () => {
    await POST(
      new Request("http://localhost:8080/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "maya", avatar: "penguin" }),
      })
    );

    // Re-selecting without avatar keeps 'penguin'
    const keepRes = await POST(
      new Request("http://localhost:8080/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "MAYA" }),
      })
    );
    const kept = await keepRes.json();
    expect(kept.isNewPlayer).toBe(false);
    expect(kept.player.name).toBe("Maya");
    expect(kept.player.avatar).toBe("penguin");

    // Re-selecting with a new avatar updates it in PostgreSQL
    const switchRes = await POST(
      new Request("http://localhost:8080/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "maya", avatar: "dolphin" }),
      })
    );
    const switched = await switchRes.json();
    expect(switched.player.avatar).toBe("dolphin");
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
