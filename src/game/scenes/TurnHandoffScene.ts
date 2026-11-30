import * as Phaser from "phaser";
import { getAnimalAvatarMeta } from "@/shared/avatars";
import { getDifficultyTierMeta } from "@/shared/tiers";
import { EventBus, type StageStatePayload } from "../EventBus";
import {
  addWinterZooBackdrop,
  buildPhaserPillButton,
  PHASER_UI_FONT,
  prefersReducedMotion,
  renderPhaserAvatar,
  renderPhaserBadge,
  STAGE_HEIGHT,
  STAGE_WIDTH,
} from "../character/PhaserAvatarRenderer";

export class TurnHandoffScene extends Phaser.Scene {
  private contentGroup?: Phaser.GameObjects.Container;
  private keydownHandler?: (e: KeyboardEvent) => void;

  constructor() {
    super("TurnHandoffScene");
  }

  create(data?: { stageState?: StageStatePayload }): void {
    this.cameras.main.setBackgroundColor("#e6f8fa");
    addWinterZooBackdrop(this, STAGE_WIDTH, STAGE_HEIGHT, 0.14);

    const card = this.add.graphics();
    card.fillStyle(0xffffff, 0.93);
    card.lineStyle(3.5, 0xff4d8d, 1);
    card.fillRoundedRect(140, 56, 1000, 608, 28);
    card.strokeRoundedRect(140, 56, 1000, 608, 28);

    this.contentGroup = this.add.container(640, 304);

    buildPhaserPillButton(this, {
      x: 640,
      y: 586,
      width: 390,
      height: 62,
      label: "Ready! Start Turn →",
      variant: "pink",
      fontSize: "22px",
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

    const badgeBg = this.add.graphics();
    badgeBg.fillStyle(0xd9f7fa, 1);
    badgeBg.lineStyle(2.5, 0x008b99, 1);
    badgeBg.fillRoundedRect(-330, -206, 660, 44, 22);
    badgeBg.strokeRoundedRect(-330, -206, 660, 44, 22);

    const badgeLabel = this.add
      .text(
        0,
        -184,
        `❄️ Rotation ${match.currentRotation} of ${match.totalRotations} · ${tierMeta.handoffLabel}`,
        {
          fontFamily: PHASER_UI_FONT,
          fontSize: "18px",
          fontStyle: "700",
          color: "#006b76",
        }
      )
      .setOrigin(0.5, 0.5);

    const avatarNode = renderPhaserAvatar(
      this,
      player.pinnedBadgeId ? -48 : 0,
      -62,
      player.avatar,
      82
    );
    if (!prefersReducedMotion()) {
      this.tweens.add({
        targets: avatarNode,
        y: -74,
        duration: 440,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }

    if (player.pinnedBadgeId) {
      const pinnedNode = renderPhaserBadge(
        this,
        74,
        -62,
        player.pinnedBadgeId,
        96
      );
      this.contentGroup.add(pinnedNode);
    }

    const title = this.add
      .text(0, 58, `Up Next: ${player.name}!`, {
        fontFamily: PHASER_UI_FONT,
        fontSize: "48px",
        fontStyle: "700",
        color: "#003b44",
      })
      .setOrigin(0.5, 0.5);

    const sub = this.add
      .text(
        0,
        114,
        `Pass the controls to ${player.name} (${animalMeta.label})! Every 3 wrong guesses = Free Auto-Hint!`,
        {
          fontFamily: PHASER_UI_FONT,
          fontSize: "19px",
          fontStyle: "600",
          color: "#2b636b",
        }
      )
      .setOrigin(0.5, 0.5);

    const standingsText = match.participants
      .map((p) => `${p.name}: ${p.matchScore} pts`)
      .join("   ·   ");
    const standings = this.add
      .text(0, 172, standingsText, {
        fontFamily: PHASER_UI_FONT,
        fontSize: "18px",
        fontStyle: "700",
        color: "#b81d58",
        wordWrap: { width: 880 },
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
