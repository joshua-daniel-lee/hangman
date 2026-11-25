import fs from "node:fs/promises";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { ANIMAL_AVATAR_IDS } from "@/shared/avatars";
import {
  ZOOKEEPER_PART_ZONES,
  ZOOKEEPER_SHEET_HEIGHT,
  ZOOKEEPER_SHEET_WIDTH,
} from "@/game/character/zookeeperZones";

describe("v2 04: Zookeeper 6-zone construction & Gemini Art Guide", () => {
  test("Zookeeper single-sheet zones partition 6 valid non-empty regions within the 512x768 frame", () => {
    expect(ZOOKEEPER_PART_ZONES).toHaveLength(6);
    expect(ZOOKEEPER_PART_ZONES.map((z) => z.partNumber)).toEqual([
      1, 2, 3, 4, 5, 6,
    ]);

    for (const zone of ZOOKEEPER_PART_ZONES) {
      expect(zone.x).toBeGreaterThanOrEqual(0);
      expect(zone.y).toBeGreaterThanOrEqual(0);
      expect(zone.width).toBeGreaterThan(50);
      expect(zone.height).toBeGreaterThan(50);
      expect(zone.x + zone.width).toBeLessThanOrEqual(ZOOKEEPER_SHEET_WIDTH);
      expect(zone.y + zone.height).toBeLessThanOrEqual(ZOOKEEPER_SHEET_HEIGHT);
    }
  });

  test("GEMINI-ART-GUIDE.md documents Zookeeper construction and prompts for all 8 Animal Avatars", async () => {
    const guidePath = path.join(process.cwd(), "docs/GEMINI-ART-GUIDE.md");
    const content = await fs.readFile(guidePath, "utf8");

    expect(content).toContain("public/assets/zookeeper/zookeeper.png");
    for (const avatarId of ANIMAL_AVATAR_IDS) {
      expect(content).toContain(`public/assets/avatars/${avatarId}.png`);
    }
  });
});
