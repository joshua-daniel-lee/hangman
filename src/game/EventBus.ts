import type { AnimalAvatarId } from "@/shared/avatars";
import type { RoundView } from "@/types/domain";

export interface StageStatePayload {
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
  "next-round-requested": Record<string, never>;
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
