import type Phaser from "phaser";
import type { AnimalAvatarId } from "@/shared/avatars";

/**
 * Swap-ready seam for rendering the progressive 6-part Winter Zoo Snowman on stage.
 */
export interface CharacterDisplay {
  mount(scene: Phaser.Scene, x: number, y: number): void;
  setWrongGuesses(count: number): void;
  playWin(): void;
  playLoss(avatarId?: AnimalAvatarId): void;
  reset(): void;
  destroy(): void;
}
