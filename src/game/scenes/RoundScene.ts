import * as Phaser from "phaser";
import { getAnimalAvatarMeta, type AnimalAvatarId } from "@/shared/avatars";
import { getDifficultyTierMeta } from "@/shared/tiers";
import type { DifficultyTier, MatchView, RoundView } from "@/types/domain";
import { gameAudio } from "../audio/GameAudioManager";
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
import { SnowmanDisplay } from "../character/SnowmanDisplay";

const CATEGORY_META: Record<string, { icon: string; badgeFill: number }> = {
  Animals: { icon: "🐾", badgeFill: 0x008b99 },
  Space: { icon: "🚀", badgeFill: 0xff4d8d },
  Nature: { icon: "❄️", badgeFill: 0x008b99 },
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

/**
 * Computes how many of the 6 Snowman parts have been built by correct letter slots so far:
 * - 0 revealed slots -> 0 parts
 * - Partial progress -> 1..5 parts proportional to revealed slots (reserving part 6 for solving the Word!)
 * - Won Round (all slots revealed) -> 6 parts (complete Snowman!)
 */
export function computeBuiltSnowmanParts(round: RoundView): number {
  if (round.status === "won") return 6;
  const revealedSlots = round.maskedLetters.filter((ch) => ch !== null).length;
  if (revealedSlots <= 0 || round.letterCount <= 0) return 0;
  return Math.min(
    5,
    Math.max(1, Math.round((revealedSlots / round.letterCount) * 6))
  );
}

export class RoundScene extends Phaser.Scene {
  private snowmanDisplay: SnowmanDisplay;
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
  private soloPostWinControls?: Phaser.GameObjects.Container;
  private soloLostCta?: Phaser.GameObjects.Container;
  private selectedNextTier: DifficultyTier = 1;
  private tierOptionBgs = new Map<DifficultyTier, Phaser.GameObjects.Graphics>();
  private revealWordBtn?: Phaser.GameObjects.Container;
  private buildProgressText?: Phaser.GameObjects.Text;
  private chancesBadgeText?: Phaser.GameObjects.Text;
  private keyButtons = new Map<string, KeyButtonVisual>();

  private unsubscribeDuplicate?: () => void;
  private keydownHandler?: (event: KeyboardEvent) => void;

  constructor() {
    super("RoundScene");
    this.snowmanDisplay = new SnowmanDisplay(334);
  }

  create(data?: { stageState?: StageStatePayload }): void {
    this.cameras.main.setBackgroundColor("#e6f8fa");
    this.keyButtons.clear();
    addWinterZooBackdrop(this, STAGE_WIDTH, STAGE_HEIGHT, 0.2);
    this.createParticleTextures();

    // Left Frosted Snowman Build Stage Panel (412 x 452)
    const stageFrame = this.add.graphics();
    stageFrame.fillStyle(0xffffff, 0.9);
    stageFrame.fillRoundedRect(32, 26, 412, 452, 24);
    stageFrame.lineStyle(2.5, 0x67b7c1, 1);
    stageFrame.strokeRoundedRect(32, 26, 412, 452, 24);

    this.buildProgressText = this.add
      .text(238, 50, "⛄ SNOWMAN: 0 OF 6 PARTS BUILT", {
        fontFamily: PHASER_UI_FONT,
        fontSize: "15px",
        fontStyle: "700",
        color: "#008b99",
      })
      .setOrigin(0.5, 0.5);

    this.snowmanDisplay.mount(this, 238, 246);

    this.chancesBadgeText = this.add
      .text(238, 452, "❄️ 6 of 6 chances left", {
        fontFamily: PHASER_UI_FONT,
        fontSize: "17px",
        fontStyle: "700",
        color: "#003b44",
      })
      .setOrigin(0.5, 0.5);

    // Right Frosted Word & Category Stage Panel (784 x 452)
    const rightFrame = this.add.graphics();
    rightFrame.fillStyle(0xffffff, 0.92);
    rightFrame.fillRoundedRect(464, 26, 784, 452, 24);
    rightFrame.lineStyle(2.5, 0x67b7c1, 1);
    rightFrame.strokeRoundedRect(464, 26, 784, 452, 24);

    this.avatarGroup = this.add.container(488, 44);
    this.categorySignpost = this.add.container(856, 142);
    this.slotsGroup = this.add.container(492, 206);
    this.streakDotsGroup = this.add.container(496, 326);

    this.statusBanner = this.add.text(
      496,
      356,
      "Guess letters A–Z to build all 6 parts of your Snowman!",
      {
        fontFamily: PHASER_UI_FONT,
        fontSize: "20px",
        fontStyle: "600",
        color: "#2b636b",
        wordWrap: { width: 724 },
      }
    );

    const nextBtn = buildPhaserPillButton(this, {
      x: 856,
      y: 432,
      width: 332,
      height: 54,
      label: "Next Player's Turn →",
      variant: "pink",
      fontSize: "20px",
      onClick: () => EventBus.emit("next-round-requested", {}),
    });
    nextBtn.container.setVisible(false);
    this.nextRoundCta = nextBtn.container;
    this.nextRoundCtaLabel = nextBtn.labelText;

    // Single Player Lost CTA -> opens Game Over & Scoreboard view!
    const lostBtn = buildPhaserPillButton(this, {
      x: 856,
      y: 432,
      width: 356,
      height: 54,
      label: "See Game Over & Scores →",
      variant: "pink",
      fontSize: "20px",
      onClick: () => EventBus.emit("finish-match-requested", {}),
    });
    lostBtn.container.setVisible(false);
    this.soloLostCta = lostBtn.container;

    // Single Player Won Controls -> Low / Med / Hard difficulty pills + Play Next Round + Finish & Scores!
    this.buildSoloPostWinControls();

    const revealBtn = buildPhaserPillButton(this, {
      x: 1126,
      y: 68,
      width: 196,
      height: 44,
      label: "Reveal Word",
      variant: "outline",
      fontSize: "15px",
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
      g1.fillCircle(7, 7, 7);
      g1.generateTexture("particle-teal-star", 14, 14);
      g1.destroy();
    }

    if (!this.textures.exists("particle-pink-confetti")) {
      const g2 = this.make.graphics({ x: 0, y: 0 });
      g2.fillStyle(0xff4d8d, 1);
      g2.fillRoundedRect(0, 0, 14, 9, 3);
      g2.generateTexture("particle-pink-confetti", 14, 9);
      g2.destroy();
    }

    if (!this.textures.exists("particle-gold-sparkle")) {
      const g3 = this.make.graphics({ x: 0, y: 0 });
      g3.fillStyle(0xffb703, 1);
      g3.fillCircle(6, 6, 6);
      g3.generateTexture("particle-gold-sparkle", 12, 12);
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
      speed: { min: 80, max: 250 },
      angle: { min: 200, max: 340 },
      gravityY: 340,
      scale: { start: 1.1, end: 0 },
      lifespan: 760,
      emitting: false,
    });
    emitter.explode(quantity);
    this.time.delayedCall(820, () => emitter.destroy());
  }

  private showerWinConfetti(): void {
    if (prefersReducedMotion()) return;

    for (const [idx, x] of [240, 520, 820, 1080].entries()) {
      this.time.delayedCall(idx * 90, () => {
        this.burstParticles(
          idx % 2 === 0 ? "particle-pink-confetti" : "particle-teal-star",
          x,
          120,
          22
        );
      });
    }
  }

  private playAvatarCheer(): void {
    if (!this.activeAvatarBadgeNode || prefersReducedMotion()) return;
    this.tweens.add({
      targets: this.activeAvatarBadgeNode,
      y: 16,
      scale: 1.24,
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
    this.snowmanDisplay.destroy();
  }

  private buildSoloPostWinControls(): void {
    const group = this.add.container(856, 434);
    this.tierOptionBgs.clear();

    const tiers: Array<{ tier: DifficultyTier; label: string; x: number }> = [
      { tier: 1, label: "Low", x: -308 },
      { tier: 2, label: "Med", x: -214 },
      { tier: 3, label: "Hard", x: -120 },
    ];

    for (const spec of tiers) {
      const pill = this.add.container(spec.x, 0);
      const bg = this.add.graphics();
      const txt = this.add
        .text(0, 0, spec.label, {
          fontFamily: PHASER_UI_FONT,
          fontSize: "16px",
          fontStyle: "700",
          color: "#003b44",
        })
        .setOrigin(0.5, 0.5);
      pill.add([bg, txt]);
      pill.setSize(84, 44);
      pill.setInteractive({ useHandCursor: true });
      pill.on("pointerup", () => {
        gameAudio.playButtonPop();
        this.selectedNextTier = spec.tier;
        this.refreshSoloTierPills();
      });
      this.tierOptionBgs.set(spec.tier, bg);
      group.add(pill);
    }

    const nextRoundBtn = buildPhaserPillButton(this, {
      x: 56,
      y: 0,
      width: 230,
      height: 48,
      label: "Play Next Round →",
      variant: "pink",
      fontSize: "18px",
      onClick: () =>
        EventBus.emit("next-round-requested", {
          difficultyTier: this.selectedNextTier,
        }),
    });
    group.add(nextRoundBtn.container);

    const finishBtn = buildPhaserPillButton(this, {
      x: 274,
      y: 0,
      width: 184,
      height: 46,
      label: "Finish & Scores",
      variant: "outline",
      fontSize: "16px",
      onClick: () => EventBus.emit("finish-match-requested", {}),
    });
    group.add(finishBtn.container);

    group.setVisible(false);
    this.soloPostWinControls = group;
    this.refreshSoloTierPills();
  }

  private refreshSoloTierPills(): void {
    for (const [tier, bg] of this.tierOptionBgs.entries()) {
      const active = tier === this.selectedNextTier;
      bg.clear();
      bg.fillStyle(active ? 0xd9f7fa : 0xffffff, 1);
      bg.lineStyle(2.5, active ? 0x008b99 : 0x67b7c1, 1);
      bg.fillRoundedRect(-42, -22, 84, 44, 22);
      bg.strokeRoundedRect(-42, -22, 84, 44, 22);
    }
  }

  private buildKeyboard(): void {
    const rows = ["ABCDEFGHI", "JKLMNOPQR", "STUVWXYZ"];
    const keyWidth = 116;
    const keyHeight = 54;
    const gapX = 14;
    const gapY = 12;
    const startY = 524;

    rows.forEach((rowChars, rowIndex) => {
      const letters = [...rowChars];
      const totalRowWidth =
        letters.length * keyWidth + (letters.length - 1) * gapX;
      const startX = (STAGE_WIDTH - totalRowWidth) / 2 + keyWidth / 2;
      const y = startY + rowIndex * (keyHeight + gapY);

      letters.forEach((letter, colIndex) => {
        const x = startX + colIndex * (keyWidth + gapX);
        const container = this.add.container(x, y);
        const bg = this.add.graphics();
        const label = this.add
          .text(0, 0, letter, {
            fontFamily: PHASER_UI_FONT,
            fontSize: "22px",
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
      bg.lineStyle(2.5, 0x008b99, 1);
      bg.strokeRoundedRect(-width / 2, -height / 2, width, height, radius);
      label.setColor("#006b76");
      return;
    }

    if (state === "hint") {
      bg.fillStyle(0xfff8db, 1);
      bg.fillRoundedRect(-width / 2, -height / 2, width, height, radius);
      bg.lineStyle(2.5, 0xff4d8d, 1);
      bg.strokeRoundedRect(-width / 2, -height / 2, width, height, radius);
      label.setColor("#b81d58");
      return;
    }

    if (state === "miss") {
      bg.fillStyle(0xf2fbfb, 0.86);
      bg.fillRoundedRect(-width / 2, -height / 2, width, height, radius);
      bg.lineStyle(1.5, 0xcbe8ec, 1);
      bg.strokeRoundedRect(-width / 2, -height / 2, width, height, radius);
      label.setColor("#9bbac0");
      return;
    }

    if (state === "disabled") {
      bg.fillStyle(0xf2fbfb, 0.78);
      bg.fillRoundedRect(-width / 2, -height / 2, width, height, radius);
      bg.lineStyle(1.5, 0xcbe8ec, 1);
      bg.strokeRoundedRect(-width / 2, -height / 2, width, height, radius);
      label.setColor("#9bbac0");
      return;
    }

    bg.fillStyle(0x67b7c1, 1);
    bg.fillRoundedRect(-width / 2, -height / 2 + 3, width, height, radius);
    bg.fillStyle(0xffffff, 0.98);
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
      x: { from: visual.baseX - 6, to: visual.baseX + 6 },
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
    const prevWrongCount = this.currentRound?.wrongGuesses ?? 0;
    const round = payload.round;

    this.currentRound = round;
    this.playerName = payload.playerName;
    this.playerAvatar = payload.playerAvatar;

    if (payload.nextActionLabel && this.nextRoundCtaLabel) {
      this.nextRoundCtaLabel.setText(payload.nextActionLabel);
    }

    this.renderPlayerAvatarChip(round, payload.match);

    if (!round) {
      this.snowmanDisplay.reset();
      this.buildProgressText?.setText("⛄ SNOWMAN: 0 OF 6 PARTS BUILT");
      this.categorySignpost?.removeAll(true);
      this.slotsGroup?.removeAll(true);
      this.streakDotsGroup?.removeAll(true);
      this.nextRoundCta?.setVisible(false);
      this.soloPostWinControls?.setVisible(false);
      this.soloLostCta?.setVisible(false);
      this.revealWordBtn?.setVisible(false);
      this.statusBanner?.setText("Getting your next secret Word ready...");
      for (const visual of this.keyButtons.values()) {
        this.paintKeyState(visual, "disabled");
      }
      return;
    }

    const isBrandNewRound = prevRoundId !== round.id;
    if (isBrandNewRound) {
      this.selectedNextTier = round.difficultyTier;
      this.refreshSoloTierPills();
    }
    const isSinglePlayer = payload.match?.mode === "single";
    const builtParts = computeBuiltSnowmanParts(round);
    this.buildProgressText?.setText(
      `⛄ SNOWMAN: ${builtParts} OF 6 PARTS BUILT`
    );

    if (round.status === "won") {
      this.snowmanDisplay.playWin();
      this.playAvatarCheer();
      this.nextRoundCta?.setVisible(!isSinglePlayer);
      this.soloPostWinControls?.setVisible(isSinglePlayer);
      this.soloLostCta?.setVisible(false);
      this.revealWordBtn?.setVisible(false);
      if (!isBrandNewRound) {
        this.showerWinConfetti();
      }
    } else if (round.status === "lost") {
      this.snowmanDisplay.setBuiltParts(builtParts);
      this.snowmanDisplay.playLoss(this.playerAvatar);
      this.nextRoundCta?.setVisible(!isSinglePlayer);
      this.soloPostWinControls?.setVisible(false);
      this.soloLostCta?.setVisible(isSinglePlayer);
      this.revealWordBtn?.setVisible(false);
    } else {
      this.nextRoundCta?.setVisible(false);
      this.soloPostWinControls?.setVisible(false);
      this.soloLostCta?.setVisible(false);
      this.revealWordBtn?.setVisible(true);
      this.snowmanDisplay.setBuiltParts(builtParts);

      if (payload.autoHintLetter) {
        this.snowmanDisplay.showSpeechBubble(
          `3 wrong! Free hint '${payload.autoHintLetter}' builds more!`
        );
        this.burstParticles("particle-gold-sparkle", 238, 220, 20);
        this.burstParticles("particle-gold-sparkle", 856, 240, 24);
      } else if (isBrandNewRound) {
        this.snowmanDisplay.hideSpeechBubble();
      } else if (round.guessedLetters.length > prevGuessCount) {
        const latest = round.guessedLetters[round.guessedLetters.length - 1];
        if (latest.isCorrect) {
          this.snowmanDisplay.hideSpeechBubble();
          this.burstParticles("particle-teal-star", 238, 220, 16);
          this.burstParticles("particle-teal-star", 856, 240, 20);
        } else if (round.wrongGuesses > prevWrongCount) {
          this.snowmanDisplay.playMissWobble();
        }
      }
    }

    const remaining = Math.max(0, round.maxWrongGuesses - round.wrongGuesses);
    this.chancesBadgeText?.setText(
      `❄️ ${remaining} of ${round.maxWrongGuesses} chances left`
    );

    this.renderCategorySignpost(round, isBrandNewRound);
    this.renderWordSlots(round);
    this.renderStreakIndicator(round);
    this.renderStatusBanner(round, builtParts, payload.autoHintLetter ?? null);

    for (const visual of this.keyButtons.values()) {
      this.paintKeyState(visual, this.getLetterState(visual.letter));
    }
  }

  private renderPlayerAvatarChip(
    round: RoundView | null,
    match: MatchView | null
  ): void {
    if (!this.avatarGroup) return;
    this.avatarGroup.removeAll(true);

    const meta = getAnimalAvatarMeta(this.playerAvatar);
    const chipWidth = round?.status === "in_progress" ? 520 : 736;

    const chipBg = this.add.graphics();
    chipBg.fillStyle(0xfff0f6, 1);
    chipBg.lineStyle(2, 0xff4d8d, 1);
    chipBg.fillRoundedRect(0, 0, chipWidth, 48, 24);
    chipBg.strokeRoundedRect(0, 0, chipWidth, 48, 24);

    const avatarNode = renderPhaserAvatar(
      this,
      26,
      24,
      this.playerAvatar,
      21
    );
    this.activeAvatarBadgeNode = avatarNode;

    const tierMeta = getDifficultyTierMeta(round?.difficultyTier ?? 1);
    const scoreBit =
      match?.mode === "multiplayer"
        ? `R${match.currentRotation}/${match.totalRotations}`
        : `Tier ${tierMeta.tier} ${tierMeta.title}`;

    const label = this.add
      .text(
        56,
        24,
        `${this.playerName} (${meta.label})  ·  ${scoreBit} (${tierMeta.minLen}–${tierMeta.maxLen} Letters)`,
        {
          fontFamily: PHASER_UI_FONT,
          fontSize: "17px",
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

    const bannerText = `${meta.icon}  CATEGORY: ${round.category.toUpperCase()}  ·  ${round.letterCount} LETTERS`;
    const label = this.add
      .text(0, 0, bannerText, {
        fontFamily: PHASER_UI_FONT,
        fontSize: "28px",
        fontStyle: "700",
        color: "#ffffff",
      })
      .setOrigin(0.5, 0.5);

    const width = Math.min(736, Math.max(460, label.width + 56));
    if (label.width + 36 > width) {
      label.setFontSize(25);
    }
    const height = 64;

    const outerGlow = this.add.graphics();
    outerGlow.fillStyle(0xd9f7fa, 1);
    outerGlow.fillRoundedRect(
      -width / 2 - 6,
      -height / 2 - 6,
      width + 12,
      height + 12,
      height / 2 + 6
    );

    const pillBg = this.add.graphics();
    pillBg.fillStyle(meta.badgeFill, 1);
    pillBg.lineStyle(3, 0x003b44, 1);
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
    const maxAreaWidth = 728;
    const gap = count >= 9 ? 8 : 12;
    const slotWidth = Math.min(
      82,
      Math.floor((maxAreaWidth - gap * (count - 1)) / count)
    );
    const slotHeight = 92;
    const totalRowWidth = count * slotWidth + (count - 1) * gap;
    const offsetX = Math.max(0, Math.floor((maxAreaWidth - totalRowWidth) / 2));

    const hintedSet = new Set(
      round.guessedLetters.filter((g) => g.isHint).map((g) => g.letter)
    );
    const fullChars = round.revealedWord ? [...round.revealedWord] : null;

    for (let i = 0; i < count; i++) {
      const x = offsetX + i * (slotWidth + gap);
      const revealed = round.maskedLetters[i];
      const fallbackChar = fullChars ? fullChars[i] : "";
      const displayChar =
        revealed ?? (round.status !== "in_progress" ? fallbackChar : "");
      const wasUnrevealedOnLoss = !revealed && round.status === "lost";
      const isHintedSlot = Boolean(revealed && hintedSet.has(revealed));

      const box = this.add.graphics();
      if (isHintedSlot) {
        box.fillStyle(0xfff8db, 1);
        box.lineStyle(3, 0xff4d8d, 1);
      } else if (revealed) {
        box.fillStyle(0xd9f7fa, 1);
        box.lineStyle(3, 0x008b99, 1);
      } else if (wasUnrevealedOnLoss) {
        box.fillStyle(0xfff0f6, 1);
        box.lineStyle(3, 0xff4d8d, 1);
      } else {
        box.fillStyle(0xffffff, 1);
        box.lineStyle(3, 0x003b44, 1);
      }
      box.fillRoundedRect(x, 0, slotWidth, slotHeight, 12);
      box.strokeRoundedRect(x, 0, slotWidth, slotHeight, 12);

      const charText = this.add
        .text(x + slotWidth / 2, slotHeight / 2, displayChar, {
          fontFamily: PHASER_UI_FONT,
          fontSize: count >= 9 ? "36px" : "42px",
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
      g.lineStyle(2, filled ? 0xb81d58 : 0x008b99, 1);
      g.fillCircle(10 + i * 24, 10, 8);
      g.strokeCircle(10 + i * 24, 10, 8);
    }

    const hintLabel = this.add
      .text(84, 10, "Every 3 wrong guesses = Free Auto-Hint!", {
        fontFamily: PHASER_UI_FONT,
        fontSize: "16px",
        fontStyle: "600",
        color: "#2b636b",
      })
      .setOrigin(0, 0.5);

    this.streakDotsGroup.add([g, hintLabel]);
  }

  private renderStatusBanner(
    round: RoundView,
    builtParts: number,
    autoHintLetter: string | null
  ): void {
    if (!this.statusBanner) return;

    if (round.status === "won") {
      this.statusBanner.setColor("#006b76");
      this.statusBanner.setText(
        `⛄ You built the Snowman! Solved ${round.revealedWord} for +${round.pointsEarned} points!`
      );
      return;
    }

    if (round.status === "lost") {
      this.statusBanner.setColor("#b81d58");
      this.statusBanner.setText(
        `Out of chances! The Word was ${round.revealedWord} (${builtParts}/6 Snowman parts built · Score stays safe!).`
      );
      return;
    }

    if (autoHintLetter) {
      this.statusBanner.setColor("#b81d58");
      this.statusBanner.setText(
        `❄️ Free Auto-Hint revealed '${autoHintLetter}' — Snowman is now ${builtParts}/6 built!`
      );
      return;
    }

    this.statusBanner.setColor("#2b636b");
    if (round.guessedLetters.length === 0) {
      this.statusBanner.setText(
        "Guess letters A–Z to build all 6 parts of your Snowman!"
      );
    } else {
      const last = round.guessedLetters[round.guessedLetters.length - 1];
      const remaining = Math.max(
        0,
        round.maxWrongGuesses - round.wrongGuesses
      );
      this.statusBanner.setText(
        last.isCorrect
          ? `Nice hit! '${last.letter}' builds your Snowman (${builtParts} of 6 parts)!`
          : `No '${last.letter}' — ${remaining} ${remaining === 1 ? "chance" : "chances"} left to finish building your Snowman!`
      );
    }
  }
}
