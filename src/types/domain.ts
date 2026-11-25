import type { PseudocodeRecipeId } from "@/learning/pseudocode-recipes";

export type RoundStatus = "in_progress" | "won" | "lost";

export interface DatabaseXRayEntry {
  id: string;
  timestamp: string;
  summary: string;
  tables: string[];
  sql: string;
  params: Array<string | number | boolean | null>;
  rowCount: number;
}

export interface TelemetryEnvelope {
  xrayEntries: DatabaseXRayEntry[];
  activeRecipeId: PseudocodeRecipeId;
}

export interface Player {
  id: number;
  name: string;
  score: number;
  wins: number;
  roundsPlayed: number;
  createdAt: string;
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
  guessedAt: string;
}

export interface RoundView {
  id: number;
  playerId: number;
  status: RoundStatus;
  category: string;
  letterCount: number;
  maskedLetters: Array<string | null>;
  guessedLetters: GuessRecord[];
  wrongGuesses: number;
  maxWrongGuesses: number;
  pointsEarned: number;
  revealedWord: string | null;
  startedAt: string;
  finishedAt: string | null;
}
