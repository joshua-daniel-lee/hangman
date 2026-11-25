import * as Phaser from "phaser";
import { getAnimalAvatarMeta, type AnimalAvatarId } from "@/shared/avatars";
import { getDifficultyTierMeta } from "@/shared/tiers";
import type { RoundView } from "@/types/domain";
import { EventBus, type StageStatePayload } from "../EventBus";
import {
  buildPhaserPillButton,
  PHASER_UI_FONT,
  prefersReducedMotion,
  renderPhaserAvatar,
} from "../character/PhaserAvatarRenderer";
import { ZookeeperDisplay } from "../character/ZookeeperDisplay";

const CATEGORY_META: Record<string, { icon: string; badgeFill: number }> = {
  Animals: { icon: "🐾", badgeFill: 0x008b99 },
  Space: { icon: "🚀", badgeFill: 0xff4d8d },
  Nature: { icon: "🌿", badgeFill: 0x008b99 },
  Food: { icon: "🍓", badgeFill: 0xff4d8d },
  School: { icon: "🎒", badgeFill: 0x008b99 },
  Ocean: { icon: "🐬", badgeFill: 0x00b4c5 },
};

interface KeyButtonVisual {
  letter: string;
  container: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
  width: number;
  height: number;
  baseX: number;
  baseY: number;
}

export class RoundScene extends Phaser.Scene {
  private zookeeperDisplay: ZookeeperDisplay;
  private currentRound: RoundView | null = null;
  private playerAvatar: AnimalAvatarId = "panda";
  private playerName = "Player";

  private avatarGroup?: Phaser.GameObjects.Container;
  private activeAvatarBadgeNode?: Phaser.GameObjects.Container;
  private categorySignpost?: Phaser.GameObjects.Container;
  private slotsGroup?: Phaser.GameObjects.Container;
  private streakDotsGroup?: Phaser.GameObjects.Container;
  private statusBanner?: Phaser.GameObjects.Text;
  private nextRoundCta?: Phaser.GameObjects.Container;
  private nextRoundCtaLabel?: Phaser.GameObjects.Text;
  private revealWordBtn?: Phaser.GameObjects.Container;
  private missesBadgeText?: Phaser.GameObjects.Text;
  private keyButtons = new Map<string, KeyButtonVisual>();

  private unsubscribeDuplicate?: () => void;
  private keydownHandler?: (event: KeyboardEvent) => void;

  constructor() {
    super("RoundScene");
    this.zookeeperDisplay = new ZookeeperDisplay();
  }

  create(data?: { stageState?: StageStatePayload }): void {
    this.cameras.main.setBackgroundColor("#ffffff");
    this.keyButtons.clear();
    this.createParticleTextures();

    // Sunny Light-Mode Zoo Stage Panel (Left)
    const stageFrame = this.add.graphics();
    stageFrame.fillStyle(0xf2fbfb, 1);
    stageFrame.fillRoundedRect(18, 18, 252, 316, 18);
    stageFrame.lineStyle(2, 0xcbe8ec, 1);
    stageFrame.strokeRoundedRect(18, 18, 252, 316, 18);

    this.add
      .text(144, 38, "SUNNY ZOO STAGE", {
        fontFamily: PHASER_UI_FONT,
        fontSize: "11px",
        fontStyle: "700",
        color: "#008b99",
      })
      .setOrigin(0.5, 0.5);

    this.zookeeperDisplay.mount(this, 144, 184);

    this.missesBadgeText = this.add
      .text(144, 314, "6 of 6 chances left", {
        fontFamily: PHASER_UI_FONT,
        fontSize: "13px",
        fontStyle: "700",
        color: "#003b44",
      })
      .setOrigin(0.5, 0.5);

    // Active Player Avatar Pill + Big Category Signpost + Word Tiles (Right)
    this.avatarGroup = this.add.container(292, 20);
    this.categorySignpost = this.add.container(558, 86);
    this.slotsGroup = this.add.container(292, 146);
    this.streakDotsGroup = this.add.container(292, 224);

    this.statusBanner = this.add.text(
      292,
      252,
      "Tap a letter pill below or press A–Z on your keyboard!",
      {
        fontFamily: PHASER_UI_FONT,
        fontSize: "15px",
        fontStyle: "600",
        color: "#2b636b",
        wordWrap: { width: 530 },
      }
    );

    const nextBtn = buildPhaserPillButton(this, {
      x: 416,
      y: 312,
      width: 248,
      height: 44,
      label: "Play Next Round →",
      variant: "pink",
      fontSize: "15px",
      onClick: () => EventBus.emit("next-round-requested", {}),
    });
    nextBtn.container.setVisible(false);
    this.nextRoundCta = nextBtn.container;
    this.nextRoundCtaLabel = nextBtn.labelText;

    const revealBtn = buildPhaserPillButton(this, {
      x: 718,
      y: 312,
      width: 204,
      height: 40,
      label: "Give Up / Reveal Word",
      variant: "outline",
      fontSize: "13px",
      onClick: () => EventBus.emit("reveal-word-requested", {}),
    });
    revealBtn.container.setVisible(false);
    this.revealWordBtn = revealBtn.container;

    this.buildKeyboard();

    this.unsubscribeDuplicate = EventBus.on(
      "duplicate-letter-pressed",
      ({ letter }) => {
        this.shakeKeyButton(letter);
      }
    );

    this.keydownHandler = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable ||
          target.closest("dialog[open]"))
      ) {
        return;
      }
      const upper = event.key.toUpperCase();
      if (/^[A-Z]$/.test(upper)) {
        this.handleLetterIntent(upper);
      }
    };
    window.addEventListener("keydown", this.keydownHandler);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanupListeners();
    });
    this.events.once(Phaser.Scenes.Events.DESTROY, () => {
      this.cleanupListeners();
    });

    if (data?.stageState) {
      this.applyStageState(data.stageState);
    }
  }

  private createParticleTextures(): void {
    if (!this.textures.exists("particle-teal-star")) {
      const g1 = this.make.graphics({ x: 0, y: 0 });
      g1.fillStyle(0x00b4c5, 1);
      g1.fillCircle(6, 6, 6);
      g1.generateTexture("particle-teal-star", 12, 12);
      g1.destroy();
    }

    if (!this.textures.exists("particle-pink-confetti")) {
      const g2 = this.make.graphics({ x: 0, y: 0 });
      g2.fillStyle(0xff4d8d, 1);
      g2.fillRoundedRect(0, 0, 12, 8, 3);
      g2.generateTexture("particle-pink-confetti", 12, 8);
      g2.destroy();
    }

    if (!this.textures.exists("particle-gold-sparkle")) {
      const g3 = this.make.graphics({ x: 0, y: 0 });
      g3.fillStyle(0xffb703, 1);
      g3.fillCircle(5, 5, 5);
      g3.generateTexture("particle-gold-sparkle", 10, 10);
      g3.destroy();
    }
  }

  private burstParticles(
    texture: string,
    x: number,
    y: number,
    quantity: number
  ): void {
    if (prefersReducedMotion()) return;

    const emitter = this.add.particles(x, y, texture, {
      speed: { min: 65, max: 210 },
      angle: { min: 200, max: 340 },
      gravityY: 320,
      scale: { start: 1, end: 0 },
      lifespan: 720,
      emitting: false,
    });
    emitter.explode(quantity);
    this.time.delayedCall(800, () => emitter.destroy());
  }

  private showerWinConfetti(): void {
    if (prefersReducedMotion()) return;

    for (const [idx, x] of [210, 390, 560, 720].entries()) {
      this.time.delayedCall(idx * 90, () => {
        this.burstParticles(
          idx % 2 === 0 ? "particle-pink-confetti" : "particle-teal-star",
          x,
          95,
          18
        );
      });
    }
  }

  private playAvatarCheer(): void {
    if (!this.activeAvatarBadgeNode || prefersReducedMotion()) return;
    this.tweens.add({
      targets: this.activeAvatarBadgeNode,
      y: 12,
      scale: 1.22,
      duration: 190,
      yoyo: true,
      repeat: 2,
      ease: "Sine.easeOut",
    });
  }

  private cleanupListeners(): void {
    this.unsubscribeDuplicate?.();
    if (this.keydownHandler) {
      window.removeEventListener("keydown", this.keydownHandler);
      this.keydownHandler = undefined;
    }
    this.zookeeperDisplay.destroy();
  }

  private buildKeyboard(): void {
    const rows = ["ABCDEFGHI", "JKLMNOPQR", "STUVWXYZ"];
    const keyWidth = 76;
    const keyHeight = 43;
    const gapX = 10;
    const gapY = 10;
    const startY = 374;

    rows.forEach((rowChars, rowIndex) => {
      const letters = [...rowChars];
      const totalRowWidth =
        letters.length * keyWidth + (letters.length - 1) * gapX;
      const startX = (840 - totalRowWidth) / 2 + keyWidth / 2;
      const y = startY + rowIndex * (keyHeight + gapY);

      letters.forEach((letter, colIndex) => {
        const x = startX + colIndex * (keyWidth + gapX);
        const container = this.add.container(x, y);
        const bg = this.add.graphics();
        const label = this.add
          .text(0, 0, letter, {
            fontFamily: PHASER_UI_FONT,
            fontSize: "15px",
            fontStyle: "700",
            color: "#003b44",
          })
          .setOrigin(0.5, 0.5);

        container.add([bg, label]);
        container.setSize(keyWidth, keyHeight);
        container.setInteractive({ useHandCursor: true });

        const visual: KeyButtonVisual = {
          letter,
          container,
          bg,
          label,
          width: keyWidth,
          height: keyHeight,
          baseX: x,
          baseY: y,
        };

        this.paintKeyState(visual, "default");

        container.on("pointerdown", () => {
          const state = this.getLetterState(letter);
          if (state === "default") {
            this.paintKeyState(visual, "pressed");
          }
        });

        container.on("pointerup", () => {
          this.handleLetterIntent(letter);
        });

        container.on("pointerout", () => {
          const state = this.getLetterState(letter);
          this.paintKeyState(visual, state);
        });

        this.keyButtons.set(letter, visual);
      });
    });
  }

  private getLetterState(
    letter: string
  ): "default" | "hit" | "hint" | "miss" | "disabled" {
    if (!this.currentRound) return "disabled";
    const found = this.currentRound.guessedLetters.find(
      (g) => g.letter === letter
    );
    if (found) {
      if (found.isHint) return "hint";
      return found.isCorrect ? "hit" : "miss";
    }
    if (this.currentRound.status !== "in_progress") {
      return "disabled";
    }
    return "default";
  }

  private paintKeyState(
    visual: KeyButtonVisual,
    state: "default" | "pressed" | "hit" | "hint" | "miss" | "disabled"
  ): void {
    const { bg, label, width, height } = visual;
    const radius = height / 2;
    bg.clear();

    if (state === "pressed") {
      bg.fillStyle(0xff4d8d, 1);
      bg.fillRoundedRect(-width / 2, -height / 2, width, height, radius);
      label.setColor("#ffffff");
      return;
    }

    if (state === "hit") {
      bg.fillStyle(0xd9f7fa, 1);
      bg.fillRoundedRect(-width / 2, -height / 2, width, height, radius);
      bg.lineStyle(2, 0x008b99, 1);
      bg.strokeRoundedRect(-width / 2, -height / 2, width, height, radius);
      label.setColor("#006b76");
      return;
    }

    if (state === "hint") {
      bg.fillStyle(0xfff8db, 1);
      bg.fillRoundedRect(-width / 2, -height / 2, width, height, radius);
      bg.lineStyle(2, 0xff4d8d, 1);
      bg.strokeRoundedRect(-width / 2, -height / 2, width, height, radius);
      label.setColor("#b81d58");
      return;
    }

    if (state === "miss") {
      bg.fillStyle(0xf2fbfb, 1);
      bg.fillRoundedRect(-width / 2, -height / 2, width, height, radius);
      bg.lineStyle(1.5, 0xcbe8ec, 1);
      bg.strokeRoundedRect(-width / 2, -height / 2, width, height, radius);
      label.setColor("#9bbac0");
      return;
    }

    if (state === "disabled") {
      bg.fillStyle(0xf2fbfb, 1);
      bg.fillRoundedRect(-width / 2, -height / 2, width, height, radius);
      bg.lineStyle(1, 0xcbe8ec, 1);
      bg.strokeRoundedRect(-width / 2, -height / 2, width, height, radius);
      label.setColor("#9bbac0");
      return;
    }

    bg.fillStyle(0xffffff, 1);
    bg.fillRoundedRect(-width / 2, -height / 2, width, height, radius);
    bg.lineStyle(2, 0x67b7c1, 1);
    bg.strokeRoundedRect(-width / 2, -height / 2, width, height, radius);
    label.setColor("#003b44");
  }

  private handleLetterIntent(letter: string): void {
    if (!this.currentRound || this.currentRound.status !== "in_progress") {
      return;
    }

    const alreadyGuessed = this.currentRound.guessedLetters.some(
      (g) => g.letter === letter
    );
    if (alreadyGuessed) {
      this.shakeKeyButton(letter);
      return;
    }

    EventBus.emit("letter-guess-requested", { letter });
  }

  private shakeKeyButton(letter: string): void {
    const visual = this.keyButtons.get(letter);
    if (!visual || prefersReducedMotion()) return;
    this.tweens.add({
      targets: visual.container,
      x: { from: visual.baseX - 5, to: visual.baseX + 5 },
      duration: 45,
      yoyo: true,
      repeat: 2,
      onComplete: () => {
        visual.container.setPosition(visual.baseX, visual.baseY);
      },
    });
  }

  applyStageState(payload: StageStatePayload): void {
    const prevRoundId = this.currentRound?.id ?? null;
    const prevGuessCount = this.currentRound?.guessedLetters.length ?? 0;
    const round = payload.round;

    this.currentRound = round;
    this.playerName = payload.playerName;
    this.playerAvatar = payload.playerAvatar;

    if (payload.nextActionLabel && this.nextRoundCtaLabel) {
      this.nextRoundCtaLabel.setText(payload.nextActionLabel);
    }

    this.renderPlayerAvatarChip(round);

    if (!round) {
      this.zookeeperDisplay.reset();
      this.categorySignpost?.removeAll(true);
      this.slotsGroup?.removeAll(true);
      this.streakDotsGroup?.removeAll(true);
      this.nextRoundCta?.setVisible(false);
      this.revealWordBtn?.setVisible(false);
      this.statusBanner?.setText("Getting your next secret Word ready...");
      for (const visual of this.keyButtons.values()) {
        this.paintKeyState(visual, "disabled");
      }
      return;
    }

    const isBrandNewRound = prevRoundId !== round.id;

    if (round.status === "won") {
      this.zookeeperDisplay.setWrongGuesses(round.wrongGuesses);
      this.zookeeperDisplay.playWin();
      this.playAvatarCheer();
      this.nextRoundCta?.setVisible(true);
      this.revealWordBtn?.setVisible(false);
      if (!isBrandNewRound) {
        this.showerWinConfetti();
      }
    } else if (round.status === "lost") {
      // Completed Zookeeper waves & gently guides the mischievous animal home on both 6th miss & Give Up / Reveal Word!
      this.zookeeperDisplay.playLoss(this.playerAvatar);
      this.nextRoundCta?.setVisible(true);
      this.revealWordBtn?.setVisible(false);
    } else {
      this.nextRoundCta?.setVisible(false);
      this.revealWordBtn?.setVisible(true);
      this.zookeeperDisplay.setWrongGuesses(round.wrongGuesses);

      if (payload.autoHintLetter) {
        this.zookeeperDisplay.showSpeechBubble(
          `3 misses! Free hint: '${payload.autoHintLetter}'!`
        );
        this.burstParticles("particle-gold-sparkle", 545, 175, 22);
      } else if (isBrandNewRound) {
        this.zookeeperDisplay.hideSpeechBubble();
      } else if (round.guessedLetters.length > prevGuessCount) {
        const latest = round.guessedLetters[round.guessedLetters.length - 1];
        if (latest.isCorrect) {
          this.zookeeperDisplay.hideSpeechBubble();
          this.burstParticles("particle-teal-star", 545, 175, 16);
        }
      }
    }

    const remaining = Math.max(0, round.maxWrongGuesses - round.wrongGuesses);
    this.missesBadgeText?.setText(
      `${remaining} of ${round.maxWrongGuesses} chances left`
    );

    this.renderCategorySignpost(round, isBrandNewRound);
    this.renderWordSlots(round);
    this.renderStreakIndicator(round);
    this.renderStatusBanner(round, payload.autoHintLetter ?? null);

    for (const visual of this.keyButtons.values()) {
      this.paintKeyState(visual, this.getLetterState(visual.letter));
    }
  }

  private renderPlayerAvatarChip(round: RoundView | null): void {
    if (!this.avatarGroup) return;
    this.avatarGroup.removeAll(true);

    const meta = getAnimalAvatarMeta(this.playerAvatar);
    const chipBg = this.add.graphics();
    chipBg.fillStyle(0xfff0f6, 1);
    chipBg.lineStyle(1.5, 0xff4d8d, 1);
    chipBg.fillRoundedRect(0, 0, 528, 36, 18);
    chipBg.strokeRoundedRect(0, 0, 528, 36, 18);

    const avatarNode = renderPhaserAvatar(
      this,
      20,
      18,
      this.playerAvatar,
      15
    );
    this.activeAvatarBadgeNode = avatarNode;

    const tierLabel = getDifficultyTierMeta(
      round?.difficultyTier ?? 1
    ).roundChipLabel;

    const label = this.add
      .text(
        42,
        18,
        `${this.playerName} (${meta.label})  ·  ${tierLabel}`,
        {
          fontFamily: PHASER_UI_FONT,
          fontSize: "13px",
          fontStyle: "700",
          color: "#003b44",
        }
      )
      .setOrigin(0, 0.5);

    this.avatarGroup.add([chipBg, avatarNode, label]);
  }

  private renderCategorySignpost(
    round: RoundView,
    animateEntrance: boolean
  ): void {
    if (!this.categorySignpost) return;
    this.categorySignpost.removeAll(true);

    const meta = CATEGORY_META[round.category] ?? {
      icon: "⭐",
      badgeFill: 0x008b99,
    };

    // DESIGN.md {typography.category-banner}: 26px (24px–28px range)
    const bannerText = `${meta.icon} ${round.category.toUpperCase()} · ${round.letterCount} LETTERS`;
    const label = this.add
      .text(0, 0, bannerText, {
        fontFamily: PHASER_UI_FONT,
        fontSize: "26px",
        fontStyle: "700",
        color: "#ffffff",
      })
      .setOrigin(0.5, 0.5);

    const width = Math.min(536, Math.max(330, label.width + 44));
    if (label.width + 28 > width) {
      label.setFontSize(24);
    }
    const height = 52;

    const outerGlow = this.add.graphics();
    outerGlow.fillStyle(0xd9f7fa, 1);
    outerGlow.fillRoundedRect(
      -width / 2 - 5,
      -height / 2 - 5,
      width + 10,
      height + 10,
      height / 2 + 5
    );

    const pillBg = this.add.graphics();
    pillBg.fillStyle(meta.badgeFill, 1);
    pillBg.lineStyle(2.5, 0x003b44, 1);
    pillBg.fillRoundedRect(-width / 2, -height / 2, width, height, height / 2);
    pillBg.strokeRoundedRect(
      -width / 2,
      -height / 2,
      width,
      height,
      height / 2
    );

    this.categorySignpost.add([outerGlow, pillBg, label]);

    if (animateEntrance && !prefersReducedMotion()) {
      this.categorySignpost.setScale(0.88);
      this.tweens.add({
        targets: this.categorySignpost,
        scale: 1,
        duration: 240,
        ease: "Back.easeOut",
      });
    }
  }

  private renderWordSlots(round: RoundView): void {
    if (!this.slotsGroup) return;
    this.slotsGroup.removeAll(true);

    const count = round.letterCount;
    const maxAreaWidth = 528;
    const gap = count >= 9 ? 6 : 8;
    const slotWidth = Math.min(
      54,
      Math.floor((maxAreaWidth - gap * (count - 1)) / count)
    );
    const slotHeight = 64;

    const hintedSet = new Set(
      round.guessedLetters.filter((g) => g.isHint).map((g) => g.letter)
    );
    const fullChars = round.revealedWord ? [...round.revealedWord] : null;

    for (let i = 0; i < count; i++) {
      const x = i * (slotWidth + gap);
      const revealed = round.maskedLetters[i];
      const fallbackChar = fullChars ? fullChars[i] : "";
      const displayChar =
        revealed ?? (round.status !== "in_progress" ? fallbackChar : "");
      const wasUnrevealedOnLoss = !revealed && round.status === "lost";
      const isHintedSlot = Boolean(revealed && hintedSet.has(revealed));

      const box = this.add.graphics();
      if (isHintedSlot) {
        box.fillStyle(0xfff8db, 1);
        box.lineStyle(2.5, 0xff4d8d, 1);
      } else if (revealed) {
        box.fillStyle(0xd9f7fa, 1);
        box.lineStyle(2.5, 0x008b99, 1);
      } else if (wasUnrevealedOnLoss) {
        box.fillStyle(0xfff0f6, 1);
        box.lineStyle(2.5, 0xff4d8d, 1);
      } else {
        box.fillStyle(0xffffff, 1);
        box.lineStyle(2.5, 0x003b44, 1);
      }
      box.fillRoundedRect(x, 0, slotWidth, slotHeight, 10);
      box.strokeRoundedRect(x, 0, slotWidth, slotHeight, 10);

      const charText = this.add
        .text(x + slotWidth / 2, slotHeight / 2, displayChar, {
          fontFamily: PHASER_UI_FONT,
          fontSize: count >= 9 ? "24px" : "29px",
          fontStyle: "700",
          color: wasUnrevealedOnLoss ? "#b81d58" : "#003b44",
        })
        .setOrigin(0.5, 0.5);

      this.slotsGroup.add([box, charText]);
    }
  }

  private renderStreakIndicator(round: RoundView): void {
    if (!this.streakDotsGroup) return;
    this.streakDotsGroup.removeAll(true);

    if (round.status !== "in_progress") return;

    const g = this.add.graphics();
    for (let i = 0; i < 3; i++) {
      const filled = i < round.consecutiveMisses;
      g.fillStyle(filled ? 0xff4d8d : 0xd9f7fa, 1);
      g.lineStyle(1.5, filled ? 0xb81d58 : 0x008b99, 1);
      g.fillCircle(8 + i * 18, 10, 6);
      g.strokeCircle(8 + i * 18, 10, 6);
    }

    const hintLabel = this.add
      .text(62, 10, "3 misses in a row = Free Zookeeper Auto-Hint!", {
        fontFamily: PHASER_UI_FONT,
        fontSize: "12px",
        fontStyle: "600",
        color: "#2b636b",
      })
      .setOrigin(0, 0.5);

    this.streakDotsGroup.add([g, hintLabel]);
  }

  private renderStatusBanner(
    round: RoundView,
    autoHintLetter: string | null
  ): void {
    if (!this.statusBanner) return;

    if (round.status === "won") {
      this.statusBanner.setColor("#006b76");
      this.statusBanner.setText(
        `Woohoo! You solved ${round.revealedWord} and earned +${round.pointsEarned} points!`
      );
      return;
    }

    if (round.status === "lost") {
      this.statusBanner.setColor("#b81d58");
      this.statusBanner.setText(
        `Good try! The secret Word was ${round.revealedWord}. (0 pts — your Score stays safe!)`
      );
      return;
    }

    if (autoHintLetter) {
      this.statusBanner.setColor("#b81d58");
      this.statusBanner.setText(
        `Zookeeper Auto-Hint! Revealed '${autoHintLetter}' for free after 3 misses in a row!`
      );
      return;
    }

    this.statusBanner.setColor("#2b636b");
    if (round.guessedLetters.length === 0) {
      this.statusBanner.setText(
        "Tap a letter pill below or press A–Z on your keyboard!"
      );
    } else {
      const last = round.guessedLetters[round.guessedLetters.length - 1];
      this.statusBanner.setText(
        last.isCorrect
          ? `Nice hit! '${last.letter}' is in the Word!`
          : `No '${last.letter}' — part ${round.wrongGuesses} of 6 added to the Zookeeper.`
      );
    }
  }
}
