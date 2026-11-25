import * as Phaser from "phaser";
import { ANIMAL_AVATARS } from "@/shared/avatars";
import { EventBus, type StageStatePayload } from "../EventBus";
import {
  addSunlitSkyAndClouds,
  buildPhaserPillButton,
  PHASER_UI_FONT,
  prefersReducedMotion,
  renderPhaserAvatar,
} from "../character/PhaserAvatarRenderer";

export class StartScene extends Phaser.Scene {
  private resumeBtnContainer?: Phaser.GameObjects.Container;

  constructor() {
    super("StartScene");
  }

  create(data?: { stageState?: StageStatePayload }): void {
    this.cameras.main.setBackgroundColor("#ffffff");
    addSunlitSkyAndClouds(this, 840, 525);

    // Sunlit Hero Stage Card
    const card = this.add.graphics();
    card.fillStyle(0xffffff, 0.94);
    card.lineStyle(3, 0x67b7c1, 1);
    card.fillRoundedRect(46, 54, 748, 424, 24);
    card.strokeRoundedRect(46, 54, 748, 424, 24);

    // Eyebrow pill
    const eyebrowBg = this.add.graphics();
    eyebrowBg.fillStyle(0xd9f7fa, 1);
    eyebrowBg.lineStyle(1.5, 0x008b99, 1);
    eyebrowBg.fillRoundedRect(236, 76, 368, 28, 14);
    eyebrowBg.strokeRoundedRect(236, 76, 368, 28, 14);

    this.add
      .text(420, 90, "SUNNY ZOO WORD ADVENTURE · 3RD–5TH GRADE", {
        fontFamily: PHASER_UI_FONT,
        fontSize: "12px",
        fontStyle: "700",
        color: "#006b76",
      })
      .setOrigin(0.5, 0.5);

    // Bouncy Lagoon Teal & Strawberry Pink Game Logo
    const logoContainer = this.add.container(420, 148);
    const titleLeft = this.add
      .text(-108, 0, "Zookeeper", {
        fontFamily: PHASER_UI_FONT,
        fontSize: "46px",
        fontStyle: "700",
        color: "#003b44",
      })
      .setOrigin(0.5, 0.5);
    const titleRight = this.add
      .text(122, 0, "Hangman!", {
        fontFamily: PHASER_UI_FONT,
        fontSize: "46px",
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
        y: 144,
        duration: 1800,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }

    this.add
      .text(
        420,
        204,
        "Pick your favorite Animal Avatar and solve 3rd–5th grade Words before all 6 parts\nof the friendly Zookeeper arrive! Play solo or take turns with friends.",
        {
          fontFamily: PHASER_UI_FONT,
          fontSize: "15px",
          fontStyle: "500",
          color: "#2b636b",
          align: "center",
          lineSpacing: 4,
        }
      )
      .setOrigin(0.5, 0.5);

    // 8 Animal Avatar Parade Preview!
    const spacing = 74;
    const startX = 420 - ((ANIMAL_AVATARS.length - 1) * spacing) / 2;
    ANIMAL_AVATARS.forEach((animal, idx) => {
      const x = startX + idx * spacing;
      const node = renderPhaserAvatar(this, x, 286, animal.id, 27);
      this.add
        .text(x, 324, animal.label, {
          fontFamily: PHASER_UI_FONT,
          fontSize: "11px",
          fontStyle: "700",
          color: "#003b44",
        })
        .setOrigin(0.5, 0.5);

      if (!prefersReducedMotion()) {
        this.tweens.add({
          targets: node,
          y: 280,
          duration: 750,
          delay: idx * 90,
          yoyo: true,
          repeat: -1,
          ease: "Sine.easeInOut",
        });
      }
    });

    // Primary Mode Pill Buttons
    buildPhaserPillButton(this, {
      x: 245,
      y: 382,
      width: 224,
      height: 50,
      label: "🐾 Single Player",
      variant: "teal",
      fontSize: "17px",
      onClick: () => EventBus.emit("start-single-requested", {}),
    });

    buildPhaserPillButton(this, {
      x: 504,
      y: 382,
      width: 262,
      height: 50,
      label: "🎉 Multiplayer (2–6)",
      variant: "pink",
      fontSize: "17px",
      onClick: () => EventBus.emit("start-multi-requested", {}),
    });

    buildPhaserPillButton(this, {
      x: 706,
      y: 382,
      width: 112,
      height: 50,
      label: "+ Word",
      variant: "outline",
      fontSize: "15px",
      onClick: () => EventBus.emit("open-add-word-requested", {}),
    });

    const resumeBtn = buildPhaserPillButton(this, {
      x: 420,
      y: 440,
      width: 270,
      height: 40,
      label: "▶ Resume Active Match",
      variant: "outline",
      fontSize: "14px",
      onClick: () => EventBus.emit("resume-match-requested", {}),
    });
    this.resumeBtnContainer = resumeBtn.container;
    this.resumeBtnContainer.setVisible(Boolean(data?.stageState?.hasResumableMatch));
  }

  applyStageState(payload: StageStatePayload): void {
    this.resumeBtnContainer?.setVisible(Boolean(payload.hasResumableMatch));
  }
}
