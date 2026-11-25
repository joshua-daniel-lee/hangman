import * as Phaser from "phaser";
import { detectCustomAssets } from "./assets/CustomAssetProbe";
import { RoundScene } from "./scenes/RoundScene";

export async function startHangmanPhaserGame(
  parent: HTMLElement
): Promise<Phaser.Game> {
  const manifest = await detectCustomAssets();

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    width: 840,
    height: 525,
    parent,
    backgroundColor: "#ffffff",
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_HORIZONTALLY,
    },
    scene: [new RoundScene(manifest)],
  };

  return new Phaser.Game(config);
}
