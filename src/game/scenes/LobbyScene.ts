import * as Phaser from "phaser";
import { getAnimalAvatarMeta } from "@/shared/avatars";
import type { StageStatePayload } from "../EventBus";
import {
  addSunlitSkyAndClouds,
  PHASER_UI_FONT,
  prefersReducedMotion,
  renderPhaserAvatar,
} from "../character/PhaserAvatarRenderer";
import { ZookeeperDisplay } from "../character/ZookeeperDisplay";

export class LobbyScene extends Phaser.Scene {
  private zookeeperDisplay: ZookeeperDisplay;
  private previewGroup?: Phaser.GameObjects.Container;
  private rosterGroup?: Phaser.GameObjects.Container;
  private headerBadge?: Phaser.GameObjects.Text;

  constructor() {
    super("LobbyScene");
    this.zookeeperDisplay = new ZookeeperDisplay();
  }

  create(data?: { stageState?: StageStatePayload }): void {
    this.cameras.main.setBackgroundColor("#ffffff");
    addSunlitSkyAndClouds(this, 840, 525);

    const card = this.add.graphics();
    card.fillStyle(0xffffff, 0.94);
    card.lineStyle(2.5, 0x67b7c1, 1);
    card.fillRoundedRect(24, 24, 792, 477, 22);
    card.strokeRoundedRect(24, 24, 792, 477, 22);

    this.headerBadge = this.add
      .text(420, 58, "ZOO ENTRANCE LOBBY", {
        fontFamily: PHASER_UI_FONT,
        fontSize: "20px",
        fontStyle: "700",
        color: "#008b99",
      })
      .setOrigin(0.5, 0.5);

    // Friendly Zookeeper greeting players at the Zoo Gate on the left!
    this.zookeeperDisplay.mount(this, 195, 272);
    this.zookeeperDisplay.setWrongGuesses(6);
    this.zookeeperDisplay.showSpeechBubble("Welcome to the Sunny Zoo!");

    this.previewGroup = this.add.container(545, 200);
    this.rosterGroup = this.add.container(545, 392);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.zookeeperDisplay.destroy();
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
        ? "PASS & PLAY MULTIPLAYER LOBBY · 3 ESCALATING ROUNDS"
        : "SINGLE PLAYER ZOO LOBBY · ESCALATING ROUNDS"
    );

    this.previewGroup.removeAll(true);
    const previewCard = this.add.graphics();
    previewCard.fillStyle(0xfff0f6, 1);
    previewCard.lineStyle(2.5, 0xff4d8d, 1);
    previewCard.fillRoundedRect(-195, -96, 390, 196, 20);
    previewCard.strokeRoundedRect(-195, -96, 390, 196, 20);

    const avatarNode = renderPhaserAvatar(this, 0, -24, avatarId, 46);
    if (!prefersReducedMotion()) {
      this.tweens.add({
        targets: avatarNode,
        y: -30,
        duration: 550,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }

    const nameLabel = this.add
      .text(0, 44, typedName, {
        fontFamily: PHASER_UI_FONT,
        fontSize: "24px",
        fontStyle: "700",
        color: "#003b44",
      })
      .setOrigin(0.5, 0.5);

    const subLabel = this.add
      .text(0, 74, `${meta.label} Avatar Selected`, {
        fontFamily: PHASER_UI_FONT,
        fontSize: "14px",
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
          -54,
          roster.length === 0
            ? "Sign up 2 to 6 Players on the left to line up at the Zoo Gate!"
            : `Signed-Up Turn Order (${roster.length} of 6 Players):`,
          {
            fontFamily: PHASER_UI_FONT,
            fontSize: "14px",
            fontStyle: "700",
            color: "#2b636b",
          }
        )
        .setOrigin(0.5, 0.5);
      this.rosterGroup.add(rosterTitle);

      const gap = 64;
      const startX = -((Math.max(1, roster.length) - 1) * gap) / 2;
      roster.forEach((p, idx) => {
        const rx = startX + idx * gap;
        const pNode = renderPhaserAvatar(this, rx, 0, p.avatar, 22);
        const pLabel = this.add
          .text(rx, 34, `#${idx + 1} ${p.name}`, {
            fontFamily: PHASER_UI_FONT,
            fontSize: "11px",
            fontStyle: "700",
            color: "#003b44",
          })
          .setOrigin(0.5, 0.5);
        this.rosterGroup?.add([pNode, pLabel]);
      });
    } else {
      const soloTip = this.add
        .text(
          0,
          -10,
          "Round 1 starts at 5–6 letters, then ramps up to 7–8 and 9–10 letters!",
          {
            fontFamily: PHASER_UI_FONT,
            fontSize: "14px",
            fontStyle: "600",
            color: "#2b636b",
            wordWrap: { width: 380 },
            align: "center",
          }
        )
        .setOrigin(0.5, 0.5);
      this.rosterGroup.add(soloTip);
    }
  }
}
