import type { DifficultyTier } from "@/types/domain";

export interface DifficultyTierMeta {
  tier: DifficultyTier;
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
    title: "Warm-Up",
    minLen: 5,
    maxLen: 6,
    bonusPoints: 0,
    roundChipLabel: "Tier 1 Warm-Up (5–6 Letters)",
    handoffLabel: "Warm-Up Round · 5 to 6 Letters",
  },
  2: {
    tier: 2,
    title: "Challenge",
    minLen: 7,
    maxLen: 8,
    bonusPoints: 15,
    roundChipLabel: "Tier 2 Challenge (7–8 Letters · +15 Bonus)",
    handoffLabel: "Challenge Round · 7 to 8 Letters (+15 Bonus Points!)",
  },
  3: {
    tier: 3,
    title: "Master",
    minLen: 9,
    maxLen: 10,
    bonusPoints: 30,
    roundChipLabel: "Tier 3 Master (9–10 Letters · +30 Bonus)",
    handoffLabel: "Master Round · 9 to 10 Letters (+30 Bonus Points!)",
  },
};

export function rotationToDifficultyTier(rotation: number): DifficultyTier {
  if (rotation <= 1) return 1;
  if (rotation === 2) return 2;
  return 3;
}

export function getDifficultyTierMeta(tier: DifficultyTier): DifficultyTierMeta {
  return DIFFICULTY_TIER_META[tier];
}
