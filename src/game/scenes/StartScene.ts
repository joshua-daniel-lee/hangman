import * as Phaser from "phaser";
import { ANIMAL_AVATARS } from "@/shared/avatars";
import { EventBus, type StageStatePayload } from "../EventBus";
import {
  addWinterZooBackdrop,
  buildPhaserPillButton,
  PHASER_HAND_FONT,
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
    card.fillRoundedRect(100, 48, 1080, 624, 28);
    card.strokeRoundedRect(100, 48, 1080, 624, 28);

    // Eyebrow pill
    const eyebrowBg = this.add.graphics();
    eyebrowBg.fillStyle(0xd9f7fa, 1);
    eyebrowBg.lineStyle(2, 0x008b99, 1);
    eyebrowBg.fillRoundedRect(375, 72, 530, 36, 18);
    eyebrowBg.strokeRoundedRect(375, 72, 530, 36, 18);

    this.add
      .text(640, 90, "❄️ WINTER ZOO WORD ADVENTURE · 3RD–5TH GRADE", {
        fontFamily: PHASER_UI_FONT,
        fontSize: "14px",
        fontStyle: "700",
        color: "#006b76",
      })
      .setOrigin(0.5, 0.5);

    // Two-Line "Aella & Meara / Build a ~~Hang~~Snowman!" Visual Lockup
    const logoContainer = this.add.container(640, 178);

    const topLine = this.add
      .text(0, -44, "Aella & Meara", {
        fontFamily: PHASER_UI_FONT,
        fontSize: "34px",
        fontStyle: "700",
        color: "#008b99",
      })
      .setOrigin(0.5, 0.5);

    const buildPrefix = this.add
      .text(0, 18, "Build a ", {
        fontFamily: PHASER_UI_FONT,
        fontSize: "54px",
        fontStyle: "700",
        color: "#003b44",
      })
      .setOrigin(0, 0.5);

    const hangWord = this.add
      .text(0, 18, "Hang", {
        fontFamily: PHASER_UI_FONT,
        fontSize: "54px",
        fontStyle: "700",
        color: "#8cb4bc",
      })
      .setOrigin(0, 0.5);

    const manSuffix = this.add
      .text(0, 18, "man!", {
        fontFamily: PHASER_UI_FONT,
        fontSize: "54px",
        fontStyle: "700",
        color: "#003b44",
      })
      .setOrigin(0, 0.5);

    const totalBottomWidth =
      buildPrefix.width + hangWord.width + manSuffix.width;
    const startBottomX = -totalBottomWidth / 2;
    buildPrefix.setX(startBottomX);
    hangWord.setX(startBottomX + buildPrefix.width);
    manSuffix.setX(startBottomX + buildPrefix.width + hangWord.width);

    const hangCenterX = hangWord.x + hangWord.width / 2;
    const strikeGraphics = this.add.graphics();
    // Crisp white halo + Strawberry Pink hand-drawn cross-out slash across "Hang"
    strikeGraphics.lineStyle(9, 0xffffff, 0.92);
    strikeGraphics.lineBetween(
      hangWord.x - 4,
      26,
      hangWord.x + hangWord.width + 4,
      10
    );
    strikeGraphics.lineStyle(5, 0xff4d8d, 1);
    strikeGraphics.lineBetween(
      hangWord.x - 4,
      26,
      hangWord.x + hangWord.width + 4,
      10
    );

    const snowHandwritten = this.add
      .text(hangCenterX, -15, "Snow", {
        fontFamily: PHASER_HAND_FONT,
        fontSize: "50px",
        fontStyle: "700",
        color: "#ff4d8d",
        stroke: "#ffffff",
        strokeThickness: 6,
      })
      .setOrigin(0.5, 0.5)
      .setAngle(-9);

    if (typeof document !== "undefined" && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (this.scene.isActive() && snowHandwritten.active) {
          snowHandwritten.setFontFamily(PHASER_HAND_FONT);
        }
      });
    }

    logoContainer.add([
      topLine,
      buildPrefix,
      hangWord,
      manSuffix,
      strikeGraphics,
      snowHandwritten,
    ]);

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
        y: 173,
        duration: 1800,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }

    this.add
      .text(
        640,
        262,
        "Pick your favorite Winter Zoo Animal Avatar and build the 6-part Snowman\nwith correct letter Guesses before your 6 chances run out!",
        {
          fontFamily: PHASER_UI_FONT,
          fontSize: "18px",
          fontStyle: "500",
          color: "#2b636b",
          align: "center",
          lineSpacing: 5,
        }
      )
      .setOrigin(0.5, 0.5);

    // 9 Custom Winter Zoo Animal Avatars Parade!
    const spacing = 112;
    const startX = 640 - ((ANIMAL_AVATARS.length - 1) * spacing) / 2;
    ANIMAL_AVATARS.forEach((animal, idx) => {
      const x = startX + idx * spacing;
      const node = renderPhaserAvatar(this, x, 374, animal.id, 42);
      this.add
        .text(x, 434, animal.label, {
          fontFamily: PHASER_UI_FONT,
          fontSize: "15px",
          fontStyle: "700",
          color: "#003b44",
        })
        .setOrigin(0.5, 0.5);

      if (!prefersReducedMotion()) {
        this.tweens.add({
          targets: node,
          y: 366,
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
      y: 518,
      width: 288,
      height: 60,
      label: "🐾 Single Player",
      variant: "teal",
      fontSize: "21px",
      onClick: () => EventBus.emit("start-single-requested", {}),
    });

    buildPhaserPillButton(this, {
      x: 668,
      y: 518,
      width: 344,
      height: 60,
      label: "🎉 Multiplayer (2–6)",
      variant: "pink",
      fontSize: "21px",
      onClick: () => EventBus.emit("start-multi-requested", {}),
    });

    buildPhaserPillButton(this, {
      x: 974,
      y: 518,
      width: 222,
      height: 60,
      label: "+ Add Word",
      variant: "outline",
      fontSize: "20px",
      onClick: () => EventBus.emit("open-add-word-requested", {}),
    });

    const resumeBtn = buildPhaserPillButton(this, {
      x: 640,
      y: 606,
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
