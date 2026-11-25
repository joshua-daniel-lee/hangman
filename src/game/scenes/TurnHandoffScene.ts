import * as Phaser from "phaser";
import { getAnimalAvatarMeta } from "@/shared/avatars";
import { getDifficultyTierMeta } from "@/shared/tiers";
import { EventBus, type StageStatePayload } from "../EventBus";
import {
  addSunlitSkyAndClouds,
  buildPhaserPillButton,
  PHASER_UI_FONT,
  prefersReducedMotion,
  renderPhaserAvatar,
} from "../character/PhaserAvatarRenderer";

export class TurnHandoffScene extends Phaser.Scene {
  private contentGroup?: Phaser.GameObjects.Container;
  private keydownHandler?: (e: KeyboardEvent) => void;

  constructor() {
    super("TurnHandoffScene");
  }

  create(data?: { stageState?: StageStatePayload }): void {
    this.cameras.main.setBackgroundColor("#ffffff");
    addSunlitSkyAndClouds(this, 840, 525);

    const card = this.add.graphics();
    card.fillStyle(0xffffff, 0.96);
    card.lineStyle(3, 0xff4d8d, 1);
    card.fillRoundedRect(70, 44, 700, 436, 24);
    card.strokeRoundedRect(70, 44, 700, 436, 24);

    this.contentGroup = this.add.container(420, 220);

    buildPhaserPillButton(this, {
      x: 420,
      y: 422,
      width: 318,
      height: 52,
      label: "Ready! Start Turn →",
      variant: "pink",
      fontSize: "18px",
      onClick: () => EventBus.emit("turn-handoff-ready", {}),
    });

    this.keydownHandler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("dialog[open], input, textarea, button")) return;
      if (e.key === "Enter") {
        EventBus.emit("turn-handoff-ready", {});
      }
    };
    window.addEventListener("keydown", this.keydownHandler);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.keydownHandler) {
        window.removeEventListener("keydown", this.keydownHandler);
        this.keydownHandler = undefined;
      }
    });

    if (data?.stageState) {
      this.applyStageState(data.stageState);
    }
  }

  applyStageState(payload: StageStatePayload): void {
    if (!this.contentGroup || !payload.match) return;
    this.contentGroup.removeAll(true);

    const match = payload.match;
    const player = match.currentPlayer;
    const animalMeta = getAnimalAvatarMeta(player.avatar);
    const tierMeta = getDifficultyTierMeta(match.difficultyTier);

    // Rotation & Difficulty Tier Badge
    const badgeBg = this.add.graphics();
    badgeBg.fillStyle(0xd9f7fa, 1);
    badgeBg.lineStyle(2, 0x008b99, 1);
    badgeBg.fillRoundedRect(-245, -148, 490, 34, 17);
    badgeBg.strokeRoundedRect(-245, -148, 490, 34, 17);

    const badgeLabel = this.add
      .text(
        0,
        -131,
        `Rotation ${match.currentRotation} of ${match.totalRotations} · ${tierMeta.handoffLabel}`,
        {
          fontFamily: PHASER_UI_FONT,
          fontSize: "14px",
          fontStyle: "700",
          color: "#006b76",
        }
      )
      .setOrigin(0.5, 0.5);

    const avatarNode = renderPhaserAvatar(this, 0, -48, player.avatar, 52);
    if (!prefersReducedMotion()) {
      this.tweens.add({
        targets: avatarNode,
        y: -58,
        duration: 420,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }

    const title = this.add
      .text(0, 36, `Up Next: ${player.name}!`, {
        fontFamily: PHASER_UI_FONT,
        fontSize: "36px",
        fontStyle: "700",
        color: "#003b44",
      })
      .setOrigin(0.5, 0.5);

    const sub = this.add
      .text(
        0,
        78,
        `Pass the controls to ${player.name} (${animalMeta.label})! 3 misses in a row = Free Auto-Hint!`,
        {
          fontFamily: PHASER_UI_FONT,
          fontSize: "15px",
          fontStyle: "600",
          color: "#2b636b",
        }
      )
      .setOrigin(0.5, 0.5);

    // Participant Match Score summary row
    const standingsText = match.participants
      .map((p) => `${p.name}: ${p.matchScore} pts`)
      .join("   ·   ");
    const standings = this.add
      .text(0, 124, standingsText, {
        fontFamily: PHASER_UI_FONT,
        fontSize: "14px",
        fontStyle: "700",
        color: "#b81d58",
        wordWrap: { width: 620 },
        align: "center",
      })
      .setOrigin(0.5, 0.5);

    this.contentGroup.add([
      badgeBg,
      badgeLabel,
      avatarNode,
      title,
      sub,
      standings,
    ]);
  }
}
