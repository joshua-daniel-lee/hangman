import * as Phaser from "phaser";
import { getAnimalAvatarMeta } from "@/shared/avatars";
import type { StageStatePayload } from "../EventBus";
import {
  addWinterZooBackdrop,
  PHASER_UI_FONT,
  prefersReducedMotion,
  renderPhaserAvatar,
  STAGE_HEIGHT,
  STAGE_WIDTH,
} from "../character/PhaserAvatarRenderer";
import { SnowmanDisplay } from "../character/SnowmanDisplay";

export class LobbyScene extends Phaser.Scene {
  private snowmanDisplay: SnowmanDisplay;
  private previewGroup?: Phaser.GameObjects.Container;
  private rosterGroup?: Phaser.GameObjects.Container;
  private headerBadge?: Phaser.GameObjects.Text;

  constructor() {
    super("LobbyScene");
    this.snowmanDisplay = new SnowmanDisplay(400);
  }

  create(data?: { stageState?: StageStatePayload }): void {
    this.cameras.main.setBackgroundColor("#e6f8fa");
    addWinterZooBackdrop(this, STAGE_WIDTH, STAGE_HEIGHT, 0.14);

    const card = this.add.graphics();
    card.fillStyle(0xffffff, 0.88);
    card.lineStyle(3, 0x67b7c1, 1);
    card.fillRoundedRect(36, 32, 1208, 656, 26);
    card.strokeRoundedRect(36, 32, 1208, 656, 26);

    this.headerBadge = this.add
      .text(640, 76, "❄️ WINTER ZOO ENTRANCE LOBBY", {
        fontFamily: PHASER_UI_FONT,
        fontSize: "24px",
        fontStyle: "700",
        color: "#008b99",
      })
      .setOrigin(0.5, 0.5);

    // Friendly full Snowman mascot greeting players on the left!
    this.snowmanDisplay.mount(this, 290, 404);
    this.snowmanDisplay.setBuiltParts(6);
    this.snowmanDisplay.showSpeechBubble("Guess letters to build a Snowman!");

    this.previewGroup = this.add.container(845, 290);
    this.rosterGroup = this.add.container(845, 566);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.snowmanDisplay.destroy();
    });

    if (data?.stageState) {
      this.applyStageState(data.stageState);
    }
  }

  applyStageState(payload: StageStatePayload): void {
    if (!this.previewGroup || !this.rosterGroup) return;

    const mode = payload.lobbyMode ?? "single";
    const avatarId = payload.lobbyPreviewAvatar ?? "panda";
    const meta = getAnimalAvatarMeta(avatarId);
    const typedName = payload.lobbyPreviewName?.trim() || "Your Explorer";
    const roster = payload.lobbyRoster ?? [];

    this.headerBadge?.setText(
      mode === "multiplayer"
        ? "❄️ PASS & PLAY MULTIPLAYER LOBBY · 3 ESCALATING WINTER ROUNDS"
        : "❄️ SINGLE PLAYER WINTER ZOO LOBBY · ESCALATING ROUNDS"
    );

    this.previewGroup.removeAll(true);
    const previewCard = this.add.graphics();
    previewCard.fillStyle(0xfff0f6, 0.96);
    previewCard.lineStyle(3, 0xff4d8d, 1);
    previewCard.fillRoundedRect(-290, -155, 580, 310, 24);
    previewCard.strokeRoundedRect(-290, -155, 580, 310, 24);

    const avatarNode = renderPhaserAvatar(this, 0, -34, avatarId, 78);
    if (!prefersReducedMotion()) {
      this.tweens.add({
        targets: avatarNode,
        y: -44,
        duration: 580,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }

    const nameLabel = this.add
      .text(0, 78, typedName, {
        fontFamily: PHASER_UI_FONT,
        fontSize: "34px",
        fontStyle: "700",
        color: "#003b44",
      })
      .setOrigin(0.5, 0.5);

    const subLabel = this.add
      .text(0, 118, `${meta.label} Avatar Selected`, {
        fontFamily: PHASER_UI_FONT,
        fontSize: "18px",
        fontStyle: "700",
        color: "#b81d58",
      })
      .setOrigin(0.5, 0.5);

    this.previewGroup.add([previewCard, avatarNode, nameLabel, subLabel]);

    this.rosterGroup.removeAll(true);
    if (mode === "multiplayer") {
      const rosterTitle = this.add
        .text(
          0,
          -74,
          roster.length === 0
            ? "Sign up 2 to 6 Players on the left to line up at the Winter Zoo Gate!"
            : `Signed-Up Turn Order (${roster.length} of 6 Players):`,
          {
            fontFamily: PHASER_UI_FONT,
            fontSize: "17px",
            fontStyle: "700",
            color: "#2b636b",
          }
        )
        .setOrigin(0.5, 0.5);
      this.rosterGroup.add(rosterTitle);

      const gap = 96;
      const startX = -((Math.max(1, roster.length) - 1) * gap) / 2;
      roster.forEach((p, idx) => {
        const rx = startX + idx * gap;
        const pNode = renderPhaserAvatar(this, rx, 0, p.avatar, 34);
        const pLabel = this.add
          .text(rx, 48, `#${idx + 1} ${p.name}`, {
            fontFamily: PHASER_UI_FONT,
            fontSize: "14px",
            fontStyle: "700",
            color: "#003b44",
          })
          .setOrigin(0.5, 0.5);
        this.rosterGroup?.add([pNode, pLabel]);
      });
    } else {
      const planLabel =
        payload.lobbyDifficultyPlan === "tier_3"
          ? "Hard Rounds (9–10 Letters · +30 Bonus)"
          : payload.lobbyDifficultyPlan === "tier_2"
            ? "Medium Rounds (7–8 Letters · +15 Bonus)"
            : "Low Rounds (5–6 Letters) — switchable after any Round!";
      const soloTip = this.add
        .text(0, -14, `Selected Difficulty: ${planLabel}`, {
          fontFamily: PHASER_UI_FONT,
          fontSize: "18px",
          fontStyle: "700",
          color: "#006b76",
          wordWrap: { width: 540 },
          align: "center",
        })
        .setOrigin(0.5, 0.5);
      this.rosterGroup.add(soloTip);
    }
  }
}
