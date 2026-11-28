import type { DifficultyPlan, DifficultyTier } from "@/types/domain";

export const DIFFICULTY_PLANS = [
  "tier_1",
  "tier_2",
  "tier_3",
  "escalating",
] as const;

export interface DifficultyTierMeta {
  tier: DifficultyTier;
  shortName: "Low" | "Med" | "Hard";
  title: string;
  minLen: number;
  maxLen: number;
  bonusPoints: number;
  roundChipLabel: string;
  handoffLabel: string;
}

export const DIFFICULTY_TIER_META: Record<DifficultyTier, DifficultyTierMeta> = {
  1: {
    tier: 1,
    shortName: "Low",
    title: "Low",
    minLen: 5,
    maxLen: 6,
    bonusPoints: 0,
    roundChipLabel: "Low Round (5–6 Letters)",
    handoffLabel: "Low Round · 5 to 6 Letters",
  },
  2: {
    tier: 2,
    shortName: "Med",
    title: "Medium",
    minLen: 7,
    maxLen: 8,
    bonusPoints: 15,
    roundChipLabel: "Medium Round (7–8 Letters · +15 Bonus)",
    handoffLabel: "Medium Round · 7 to 8 Letters (+15 Bonus Points!)",
  },
  3: {
    tier: 3,
    shortName: "Hard",
    title: "Hard",
    minLen: 9,
    maxLen: 10,
    bonusPoints: 30,
    roundChipLabel: "Hard Round (9–10 Letters · +30 Bonus)",
    handoffLabel: "Hard Round · 9 to 10 Letters (+30 Bonus Points!)",
  },
};

export function isDifficultyPlan(value: unknown): value is DifficultyPlan {
  return (
    typeof value === "string" &&
    (DIFFICULTY_PLANS as readonly string[]).includes(value)
  );
}

export function isDifficultyTier(value: unknown): value is DifficultyTier {
  return value === 1 || value === 2 || value === 3;
}

export function rotationToDifficultyTier(rotation: number): DifficultyTier {
  if (rotation <= 1) return 1;
  if (rotation === 2) return 2;
  return 3;
}

export function tierToDifficultyPlan(tier: DifficultyTier): DifficultyPlan {
  if (tier === 1) return "tier_1";
  if (tier === 2) return "tier_2";
  return "tier_3";
}

export function resolveTierForPlan(
  plan: DifficultyPlan,
  rotation: number
): DifficultyTier {
  if (plan === "tier_1") return 1;
  if (plan === "tier_2") return 2;
  if (plan === "tier_3") return 3;
  return rotationToDifficultyTier(rotation);
}

export function getDifficultyTierMeta(tier: DifficultyTier): DifficultyTierMeta {
  return DIFFICULTY_TIER_META[tier];
}
