import * as Phaser from "phaser";
import { RoundScene } from "./scenes/RoundScene";

export function startHangmanPhaserGame(parent: HTMLElement): Phaser.Game {
  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    width: 820,
    height: 510,
    parent,
    backgroundColor: "#ffffff",
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_HORIZONTALLY,
    },
    scene: [RoundScene],
  };

  return new Phaser.Game(config);
}
