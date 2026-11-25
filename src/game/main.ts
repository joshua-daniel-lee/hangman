import * as Phaser from "phaser";
import {
  detectCustomAssets,
  type CustomAssetManifest,
} from "./assets/CustomAssetProbe";
import {
  EventBus,
  type PhaserSceneMode,
  type StageStatePayload,
} from "./EventBus";
import { LobbyScene } from "./scenes/LobbyScene";
import { MatchWinnerScene } from "./scenes/MatchWinnerScene";
import { RoundScene } from "./scenes/RoundScene";
import { StartScene } from "./scenes/StartScene";
import { TurnHandoffScene } from "./scenes/TurnHandoffScene";

const SCENE_KEY_BY_MODE: Record<PhaserSceneMode, string> = {
  start: "StartScene",
  lobby: "LobbyScene",
  handoff: "TurnHandoffScene",
  round: "RoundScene",
  winner: "MatchWinnerScene",
};

interface StageUpdatableScene extends Phaser.Scene {
  applyStageState?: (payload: StageStatePayload) => void;
}

class BootScene extends Phaser.Scene {
  private manifest: CustomAssetManifest;

  constructor(manifest: CustomAssetManifest) {
    super("BootScene");
    this.manifest = manifest;
  }

  preload(): void {
    if (this.manifest.zookeeperMode === "layers") {
      for (let i = 1; i <= 6; i++) {
        this.load.image(
          `zookeeper-part-${i}`,
          `/assets/zookeeper/part-${i}.png`
        );
      }
    } else if (this.manifest.zookeeperMode === "single-sheet") {
      this.load.image("zookeeper-full", "/assets/zookeeper/zookeeper.png");
    }

    for (const avatarId of this.manifest.availableAvatars) {
      this.load.image(`avatar-${avatarId}`, `/assets/avatars/${avatarId}.png`);
    }
  }

  create(): void {
    EventBus.emit("current-scene-ready", this);
  }
}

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
    scene: [
      new BootScene(manifest),
      new StartScene(),
      new LobbyScene(),
      new TurnHandoffScene(),
      new RoundScene(),
      new MatchWinnerScene(),
    ],
  };

  const game = new Phaser.Game(config);
  let activeKey: string | null = null;

  const offStage = EventBus.on("stage-state-updated", (payload) => {
    const targetKey = SCENE_KEY_BY_MODE[payload.sceneMode];
    if (activeKey !== targetKey) {
      for (const s of game.scene.getScenes(true)) {
        if (s.scene.key !== targetKey) {
          game.scene.stop(s.scene.key);
        }
      }
      activeKey = targetKey;
      game.scene.start(targetKey, { stageState: payload });
      return;
    }

    const running = game.scene.getScene(targetKey) as StageUpdatableScene | null;
    running?.applyStageState?.(payload);
  });

  game.events.once(Phaser.Core.Events.DESTROY, () => {
    offStage();
  });

  return game;
}
