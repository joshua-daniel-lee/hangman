import type { AnimalAvatarId } from "@/shared/avatars";
import type {
  DifficultyPlan,
  DifficultyTier,
  MatchMode,
  MatchView,
  Player,
  RoundView,
} from "@/types/domain";

export type PhaserSceneMode =
  | "start"
  | "lobby"
  | "handoff"
  | "round"
  | "winner";

export interface StageStatePayload {
  sceneMode: PhaserSceneMode;
  hasResumableMatch?: boolean;
  lobbyMode?: MatchMode;
  lobbyPreviewName?: string;
  lobbyPreviewAvatar?: AnimalAvatarId;
  lobbyDifficultyPlan?: DifficultyPlan;
  lobbyRoster?: Player[];
  match: MatchView | null;
  round: RoundView | null;
  playerName: string;
  playerAvatar: AnimalAvatarId;
  autoHintLetter?: string | null;
  nextActionLabel?: string;
}

export interface HangmanEventMap {
  "current-scene-ready": unknown;
  "stage-state-updated": StageStatePayload;
  "letter-guess-requested": { letter: string };
  "duplicate-letter-pressed": { letter: string };
  "next-round-requested": { difficultyTier?: DifficultyTier };
  "finish-match-requested": Record<string, never>;
  "reveal-word-requested": Record<string, never>;
  "start-single-requested": Record<string, never>;
  "start-multi-requested": Record<string, never>;
  "resume-match-requested": Record<string, never>;
  "open-add-word-requested": Record<string, never>;
  "turn-handoff-ready": Record<string, never>;
  "play-again-requested": { difficultyPlan?: DifficultyPlan };
  "go-home-requested": Record<string, never>;
}

type Listener<T> = (payload: T) => void;

class TypedEventBus {
  private listeners = new Map<keyof HangmanEventMap, Set<Listener<unknown>>>();

  on<K extends keyof HangmanEventMap>(
    event: K,
    listener: Listener<HangmanEventMap[K]>
  ): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(listener as Listener<unknown>);
    return () => this.off(event, listener);
  }

  off<K extends keyof HangmanEventMap>(
    event: K,
    listener: Listener<HangmanEventMap[K]>
  ): void {
    this.listeners.get(event)?.delete(listener as Listener<unknown>);
  }

  emit<K extends keyof HangmanEventMap>(
    event: K,
    payload: HangmanEventMap[K]
  ): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const listener of [...set]) {
      listener(payload);
    }
  }
}

export const EventBus = new TypedEventBus();
