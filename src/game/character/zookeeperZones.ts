export interface ZookeeperZone {
  partNumber: 1 | 2 | 3 | 4 | 5 | 6;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export const ZOOKEEPER_SHEET_WIDTH = 512;
export const ZOOKEEPER_SHEET_HEIGHT = 768;

/**
 * Six non-overlapping body zones partitioning a single 512x768 front-facing
 * A-pose Zookeeper PNG so a single Gemini image reveals part-by-part with
 * zero misaligned joints!
 */
export const ZOOKEEPER_PART_ZONES: readonly ZookeeperZone[] = [
  {
    partNumber: 1,
    name: "Safari Hat",
    x: 116,
    y: 16,
    width: 280,
    height: 134,
  },
  {
    partNumber: 2,
    name: "Friendly Head",
    x: 146,
    y: 150,
    width: 220,
    height: 130,
  },
  {
    partNumber: 3,
    name: "Zookeeper Vest",
    x: 156,
    y: 280,
    width: 200,
    height: 220,
  },
  {
    partNumber: 4,
    name: "Left Arm",
    x: 16,
    y: 265,
    width: 140,
    height: 235,
  },
  {
    partNumber: 5,
    name: "Right Arm & Treat Bucket",
    x: 356,
    y: 265,
    width: 140,
    height: 235,
  },
  {
    partNumber: 6,
    name: "Safari Boots & Legs",
    x: 136,
    y: 500,
    width: 240,
    height: 252,
  },
] as const;
