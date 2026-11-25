import type Phaser from "phaser";

/**
 * Swap-ready seam for rendering the Hangman character on the Gallows.
 * v1 uses StickFigureDisplay; future iterations can swap in a custom
 * sprite/spine CharacterDisplay without changing RoundScene or React state.
 */
export interface CharacterDisplay {
  mount(scene: Phaser.Scene, x: number, y: number): void;
  setWrongGuesses(count: number): void;
  playWin(): void;
  playLoss(): void;
  reset(): void;
  destroy(): void;
}
