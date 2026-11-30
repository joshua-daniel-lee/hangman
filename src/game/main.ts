import * as Phaser from "phaser";
import { ANIMAL_AVATARS } from "@/shared/avatars";
import { probeBadgeArt } from "@/shared/badgeProbe";
import {
  BADGE_CATALOG,
  getBadgeFallbackSvgDataUri,
  type BadgeId,
} from "@/shared/badges";
import {
  rasterizePreCutoutCanvas,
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
  private availableBadgeArt: ReadonlySet<BadgeId>;

  constructor(availableBadgeArt: ReadonlySet<BadgeId>) {
    super("BootScene");
    this.availableBadgeArt = availableBadgeArt;
  }

  preload(): void {
    this.load.image("winter-bg", "/art/stage/background.webp");
    this.load.image("snowman-cutout", "/art/stage/snowman.webp");
    for (const animal of ANIMAL_AVATARS) {
      this.load.image(`avatar-${animal.id}`, animal.artPath);
    }
    for (const badge of BADGE_CATALOG) {
      const src = this.availableBadgeArt.has(badge.id)
        ? badge.artPath
        : getBadgeFallbackSvgDataUri(badge.id);
      this.load.image(`badge-${badge.id}`, src);
    }
  }

  create(): void {
    // Slice pre-cutout Snowman into 6 ground-up anatomical parts
    if (this.textures.exists("snowman-cutout")) {
      const cutoutImg = this.textures
        .get("snowman-cutout")
        .getSourceImage() as CanvasImageSource;
      const cutoutCanvas = rasterizePreCutoutCanvas(
        cutoutImg,
        SNOWMAN_CANVAS_WIDTH,
        SNOWMAN_CANVAS_HEIGHT
      );
      const partCanvases = sliceSnowmanIntoSixPartCanvases(cutoutCanvas);
      partCanvases.forEach((partCanvas, idx) => {
        const key = `snowman-part-${idx + 1}`;
        if (this.textures.exists(key)) this.textures.remove(key);
        this.textures.addCanvas(key, partCanvas);
      });
    }

    EventBus.emit("current-scene-ready", this);
  }
}

export async function startHangmanPhaserGame(
  parent: HTMLElement
): Promise<Phaser.Game> {
  const badgeProbeResults = await Promise.all(
    BADGE_CATALOG.map(async (b) => ({
      id: b.id,
      ok: await probeBadgeArt(b.id),
    }))
  );
  const availableBadgeArt = new Set<BadgeId>(
    badgeProbeResults.filter((r) => r.ok).map((r) => r.id)
  );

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
      new BootScene(availableBadgeArt),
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
