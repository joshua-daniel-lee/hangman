import * as Phaser from "phaser";
import { ANIMAL_AVATARS, OWL_FALLBACK_SVG_DATA_URI } from "@/shared/avatars";
import { probeCustomOwlArt } from "@/shared/owlProbe";
import {
  AVATAR_CANVAS_SIZE,
  createTransparentCutoutCanvas,
  sliceSnowmanIntoSixPartCanvases,
  SNOWMAN_CANVAS_HEIGHT,
  SNOWMAN_CANVAS_WIDTH,
} from "./assets/ArtProcessor";
import { STAGE_HEIGHT, STAGE_WIDTH } from "./character/PhaserAvatarRenderer";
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
  private hasCustomOwlArt: boolean;

  constructor(hasCustomOwlArt: boolean) {
    super("BootScene");
    this.hasCustomOwlArt = hasCustomOwlArt;
  }

  preload(): void {
    this.load.image("winter-bg", "/art/Background.jpeg");
    this.load.image("snowman-raw", "/art/Snowman.jpeg");
    for (const animal of ANIMAL_AVATARS) {
      const src =
        animal.id === "owl" && !this.hasCustomOwlArt
          ? OWL_FALLBACK_SVG_DATA_URI
          : animal.artPath;
      this.load.image(`avatar-raw-${animal.id}`, src);
    }
  }

  create(): void {
    // 1. Convert Snowman.jpeg into 6 transparent ground-up anatomical parts
    if (this.textures.exists("snowman-raw")) {
      const rawImg = this.textures
        .get("snowman-raw")
        .getSourceImage() as CanvasImageSource;
      const cutout = createTransparentCutoutCanvas(
        rawImg,
        SNOWMAN_CANVAS_WIDTH,
        SNOWMAN_CANVAS_HEIGHT
      );
      const partCanvases = sliceSnowmanIntoSixPartCanvases(cutout);
      partCanvases.forEach((partCanvas, idx) => {
        const key = `snowman-part-${idx + 1}`;
        if (this.textures.exists(key)) this.textures.remove(key);
        this.textures.addCanvas(key, partCanvas);
      });
    }

    // 2. Convert each Animal.jpeg into a crisp transparent cutout portrait
    for (const animal of ANIMAL_AVATARS) {
      const rawKey = `avatar-raw-${animal.id}`;
      if (!this.textures.exists(rawKey)) continue;
      const rawImg = this.textures
        .get(rawKey)
        .getSourceImage() as CanvasImageSource;
      const cutout = createTransparentCutoutCanvas(
        rawImg,
        AVATAR_CANVAS_SIZE,
        AVATAR_CANVAS_SIZE
      );
      const destKey = `avatar-${animal.id}`;
      if (this.textures.exists(destKey)) this.textures.remove(destKey);
      this.textures.addCanvas(destKey, cutout);
    }

    EventBus.emit("current-scene-ready", this);
  }
}

export async function startHangmanPhaserGame(
  parent: HTMLElement
): Promise<Phaser.Game> {
  const hasCustomOwlArt = await probeCustomOwlArt();

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    width: STAGE_WIDTH,
    height: STAGE_HEIGHT,
    parent,
    backgroundColor: "#e6f8fa",
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [
      new BootScene(hasCustomOwlArt),
      new StartScene(),
      new LobbyScene(),
      new TurnHandoffScene(),
      new RoundScene(),
      new MatchWinnerScene(),
    ],
  };

  const game = new Phaser.Game(config);
  let activeKey: string | null = null;
  let booted = false;
  let pendingState: StageStatePayload | null = null;

  const applyOrSwitch = (payload: StageStatePayload) => {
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

    const running = game.scene.getScene(
      targetKey
    ) as StageUpdatableScene | null;
    running?.applyStageState?.(payload);
  };

  const offReady = EventBus.on("current-scene-ready", () => {
    booted = true;
    if (pendingState) {
      applyOrSwitch(pendingState);
    }
  });

  const offStage = EventBus.on("stage-state-updated", (payload) => {
    pendingState = payload;
    if (!booted) return;
    applyOrSwitch(payload);
  });

  game.events.once(Phaser.Core.Events.DESTROY, () => {
    offReady();
    offStage();
  });

  return game;
}
