import * as Phaser from "phaser";
import { ANIMAL_AVATARS } from "@/shared/avatars";
import { EventBus, type StageStatePayload } from "../EventBus";
import {
  addWinterZooBackdrop,
  buildPhaserPillButton,
  PHASER_UI_FONT,
  prefersReducedMotion,
  renderPhaserAvatar,
  STAGE_HEIGHT,
  STAGE_WIDTH,
} from "../character/PhaserAvatarRenderer";

export class StartScene extends Phaser.Scene {
  private resumeBtnContainer?: Phaser.GameObjects.Container;

  constructor() {
    super("StartScene");
  }

  create(data?: { stageState?: StageStatePayload }): void {
    this.cameras.main.setBackgroundColor("#e6f8fa");
    addWinterZooBackdrop(this, STAGE_WIDTH, STAGE_HEIGHT, 0.08);

    // Frosted Sunlit Winter Zoo Hero Card
    const card = this.add.graphics();
    card.fillStyle(0xffffff, 0.9);
    card.lineStyle(3.5, 0x67b7c1, 1);
    card.fillRoundedRect(100, 56, 1080, 608, 28);
    card.strokeRoundedRect(100, 56, 1080, 608, 28);

    // Eyebrow pill
    const eyebrowBg = this.add.graphics();
    eyebrowBg.fillStyle(0xd9f7fa, 1);
    eyebrowBg.lineStyle(2, 0x008b99, 1);
    eyebrowBg.fillRoundedRect(375, 86, 530, 38, 19);
    eyebrowBg.strokeRoundedRect(375, 86, 530, 38, 19);

    this.add
      .text(640, 105, "❄️ WINTER ZOO WORD ADVENTURE · 3RD–5TH GRADE", {
        fontFamily: PHASER_UI_FONT,
        fontSize: "15px",
        fontStyle: "700",
        color: "#006b76",
      })
      .setOrigin(0.5, 0.5);

    // Bouncy Lagoon Teal & Strawberry Pink Snowman Game Logo
    const logoContainer = this.add.container(640, 178);
    const titleLeft = this.add
      .text(-156, 0, "Snowman", {
        fontFamily: PHASER_UI_FONT,
        fontSize: "62px",
        fontStyle: "700",
        color: "#003b44",
      })
      .setOrigin(0.5, 0.5);
    const titleRight = this.add
      .text(158, 0, "Hangman!", {
        fontFamily: PHASER_UI_FONT,
        fontSize: "62px",
        fontStyle: "700",
        color: "#ff4d8d",
      })
      .setOrigin(0.5, 0.5);
    logoContainer.add([titleLeft, titleRight]);

    if (!prefersReducedMotion()) {
      logoContainer.setScale(0.92);
      this.tweens.add({
        targets: logoContainer,
        scale: 1,
        duration: 420,
        ease: "Back.easeOut",
      });
      this.tweens.add({
        targets: logoContainer,
        y: 172,
        duration: 1800,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }

    this.add
      .text(
        640,
        252,
        "Pick your favorite Winter Zoo Animal Avatar and solve the secret Word before all 6\nparts of our friendly Snowman stack up! Play solo or take turns with friends.",
        {
          fontFamily: PHASER_UI_FONT,
          fontSize: "19px",
          fontStyle: "500",
          color: "#2b636b",
          align: "center",
          lineSpacing: 6,
        }
      )
      .setOrigin(0.5, 0.5);

    // 8 Custom Winter Zoo Animal Avatars Parade!
    const spacing = 122;
    const startX = 640 - ((ANIMAL_AVATARS.length - 1) * spacing) / 2;
    ANIMAL_AVATARS.forEach((animal, idx) => {
      const x = startX + idx * spacing;
      const node = renderPhaserAvatar(this, x, 368, animal.id, 46);
      this.add
        .text(x, 428, animal.label, {
          fontFamily: PHASER_UI_FONT,
          fontSize: "15px",
          fontStyle: "700",
          color: "#003b44",
        })
        .setOrigin(0.5, 0.5);

      if (!prefersReducedMotion()) {
        this.tweens.add({
          targets: node,
          y: 360,
          duration: 780,
          delay: idx * 95,
          yoyo: true,
          repeat: -1,
          ease: "Sine.easeInOut",
        });
      }
    });

    // Primary Mode Pill Buttons (MacBook Air tactile sizing)
    buildPhaserPillButton(this, {
      x: 332,
      y: 514,
      width: 288,
      height: 60,
      label: "🐾 Single Player",
      variant: "teal",
      fontSize: "21px",
      onClick: () => EventBus.emit("start-single-requested", {}),
    });

    buildPhaserPillButton(this, {
      x: 668,
      y: 514,
      width: 344,
      height: 60,
      label: "🎉 Multiplayer (2–6)",
      variant: "pink",
      fontSize: "21px",
      onClick: () => EventBus.emit("start-multi-requested", {}),
    });

    buildPhaserPillButton(this, {
      x: 974,
      y: 514,
      width: 222,
      height: 60,
      label: "+ Add Word",
      variant: "outline",
      fontSize: "20px",
      onClick: () => EventBus.emit("open-add-word-requested", {}),
    });

    const resumeBtn = buildPhaserPillButton(this, {
      x: 640,
      y: 600,
      width: 340,
      height: 48,
      label: "▶ Resume Active Match",
      variant: "outline",
      fontSize: "17px",
      onClick: () => EventBus.emit("resume-match-requested", {}),
    });
    this.resumeBtnContainer = resumeBtn.container;
    this.resumeBtnContainer.setVisible(
      Boolean(data?.stageState?.hasResumableMatch)
    );
  }

  applyStageState(payload: StageStatePayload): void {
    this.resumeBtnContainer?.setVisible(Boolean(payload.hasResumableMatch));
  }
}
