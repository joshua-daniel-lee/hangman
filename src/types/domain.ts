import type { AnimalAvatarId } from "@/shared/avatars";
import type { BadgeId } from "@/shared/badges";

export type RoundStatus = "in_progress" | "won" | "lost";
export type DifficultyTier = 1 | 2 | 3;
export type DifficultyPlan = "tier_1" | "tier_2" | "tier_3" | "escalating";
export type MatchMode = "single" | "multiplayer";
export type MatchStatus = "in_progress" | "completed";

export interface Player {
  id: number;
  name: string;
  avatar: AnimalAvatarId;
  pinnedBadgeId: BadgeId | null;
  badgeCount: number;
  score: number;
  wins: number;
  roundsPlayed: number;
  createdAt: string;
}

export interface PlayerBadgeRecord {
  badgeId: BadgeId;
  roundId: number | null;
  unlockedAt: string;
}

export interface WordBankEntry {
  id: number;
  word: string;
  category: string;
  letterCount: number;
  addedByPlayerId: number | null;
  addedByPlayerName: string | null;
  createdAt: string;
}

export interface GuessRecord {
  letter: string;
  isCorrect: boolean;
  isHint: boolean;
  guessedAt: string;
}

export interface RoundView {
  id: number;
  playerId: number;
  matchId: number | null;
  rotationNumber: number;
  difficultyTier: DifficultyTier;
  status: RoundStatus;
  category: string;
  letterCount: number;
  maskedLetters: Array<string | null>;
  guessedLetters: GuessRecord[];
  wrongGuesses: number;
  maxWrongGuesses: number;
  consecutiveMisses: number;
  hintsUsed: number;
  pointsEarned: number;
  revealedWord: string | null;
  startedAt: string;
  finishedAt: string | null;
}

export interface MatchParticipantView {
  playerId: number;
  name: string;
  avatar: AnimalAvatarId;
  pinnedBadgeId: BadgeId | null;
  badgeCount: number;
  turnOrder: number;
  matchScore: number;
  roundsWon: number;
  careerScore: number;
}

export interface MatchView {
  id: number;
  mode: MatchMode;
  status: MatchStatus;
  difficultyPlan: DifficultyPlan;
  totalRotations: number;
  currentRotation: number;
  difficultyTier: DifficultyTier;
  currentTurnIndex: number;
  currentPlayer: MatchParticipantView;
  participants: MatchParticipantView[];
  winnerPlayerIds: number[];
  activeRound: RoundView | null;
}
