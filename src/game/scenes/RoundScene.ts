import * as Phaser from "phaser";
import type { RoundView } from "@/types/domain";
import { EventBus } from "../EventBus";
import type { CharacterDisplay } from "../character/CharacterDisplay";
import { StickFigureDisplay } from "../character/StickFigureDisplay";

const UI_FONT =
  '"Euclid Circular A", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

const CATEGORY_COLORS: Record<string, number> = {
  Animals: 0x6e2cf2,
  Space: 0x0284c7,
  Nature: 0x00796b,
  Food: 0xe05d10,
  School: 0xd82b6c,
  Ocean: 0x0284c7,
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
  private characterDisplay: CharacterDisplay;
  private currentRound: RoundView | null = null;
  private categoryGroup?: Phaser.GameObjects.Container;
  private slotsGroup?: Phaser.GameObjects.Container;
  private statusBanner?: Phaser.GameObjects.Text;
  private nextRoundCta?: Phaser.GameObjects.Container;
  private missesBadgeText?: Phaser.GameObjects.Text;
  private keyButtons = new Map<string, KeyButtonVisual>();
  private unsubscribeRound?: () => void;
  private unsubscribeDuplicate?: () => void;
  private keydownHandler?: (event: KeyboardEvent) => void;

  constructor(characterDisplay?: CharacterDisplay) {
    super("RoundScene");
    this.characterDisplay = characterDisplay ?? new StickFigureDisplay();
  }

  create(): void {
    this.cameras.main.setBackgroundColor("#ffffff");

    // Subtle divider between Gallows stage (left) and secret Word slots (right)
    const stageFrame = this.add.graphics();
    stageFrame.fillStyle(0xf9fbfa, 1);
    stageFrame.fillRoundedRect(20, 20, 235, 290, 12);
    stageFrame.lineStyle(1, 0xe8edeb, 1);
    stageFrame.strokeRoundedRect(20, 20, 235, 290, 12);

    this.characterDisplay.mount(this, 138, 165);

    this.missesBadgeText = this.add
      .text(138, 292, "6 of 6 chances left", {
        fontFamily: UI_FONT,
        fontSize: "13px",
        fontStyle: "600",
        color: "#3d4f58",
      })
      .setOrigin(0.5, 0.5);

    this.categoryGroup = this.add.container(284, 30);
    this.slotsGroup = this.add.container(284, 122);

    this.statusBanner = this.add.text(
      284,
      208,
      "Click a pill button below or press A–Z on your keyboard!",
      {
        fontFamily: UI_FONT,
        fontSize: "15px",
        fontStyle: "500",
        color: "#3d4f58",
        wordWrap: { width: 510 },
      }
    );

    this.buildNextRoundButton();
    this.buildKeyboard();

    this.unsubscribeRound = EventBus.on("round-state-updated", (round) => {
      this.applyRoundState(round);
    });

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

    EventBus.emit("current-scene-ready", this);
  }

  private buildNextRoundButton(): void {
    const btnWidth = 210;
    const btnHeight = 42;
    const container = this.add.container(284 + btnWidth / 2, 282);
    const bg = this.add.graphics();
    const text = this.add
      .text(0, 0, "Play Next Round →", {
        fontFamily: UI_FONT,
        fontSize: "14px",
        fontStyle: "600",
        color: "#001e2b",
      })
      .setOrigin(0.5, 0.5);

    const paint = (pressed: boolean) => {
      bg.clear();
      bg.fillStyle(pressed ? 0xd82b6c : 0xff4d8d, 1);
      bg.fillRoundedRect(
        -btnWidth / 2,
        -btnHeight / 2,
        btnWidth,
        btnHeight,
        btnHeight / 2
      );
      text.setColor(pressed ? "#ffffff" : "#001e2b");
    };
    paint(false);

    container.add([bg, text]);
    container.setSize(btnWidth, btnHeight);
    container.setInteractive({ useHandCursor: true });
    container.on("pointerdown", () => paint(true));
    container.on("pointerout", () => paint(false));
    container.on("pointerup", () => {
      paint(false);
      EventBus.emit("next-round-requested", {});
    });

    container.setVisible(false);
    this.nextRoundCta = container;
  }

  private cleanupListeners(): void {
    this.unsubscribeRound?.();
    this.unsubscribeDuplicate?.();
    if (this.keydownHandler) {
      window.removeEventListener("keydown", this.keydownHandler);
      this.keydownHandler = undefined;
    }
    this.characterDisplay.destroy();
  }

  private buildKeyboard(): void {
    const rows = ["ABCDEFGHI", "JKLMNOPQR", "STUVWXYZ"];
    const keyWidth = 74;
    const keyHeight = 42;
    const gapX = 10;
    const gapY = 10;
    const startY = 352;

    rows.forEach((rowChars, rowIndex) => {
      const letters = [...rowChars];
      const totalRowWidth =
        letters.length * keyWidth + (letters.length - 1) * gapX;
      const startX = (820 - totalRowWidth) / 2 + keyWidth / 2;
      const y = startY + rowIndex * (keyHeight + gapY);

      letters.forEach((letter, colIndex) => {
        const x = startX + colIndex * (keyWidth + gapX);
        const container = this.add.container(x, y);
        const bg = this.add.graphics();
        const label = this.add
          .text(0, 0, letter, {
            fontFamily: UI_FONT,
            fontSize: "15px",
            fontStyle: "600",
            color: "#001e2b",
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
  ): "default" | "hit" | "miss" | "disabled" {
    if (!this.currentRound) return "disabled";
    const found = this.currentRound.guessedLetters.find(
      (g) => g.letter === letter
    );
    if (found) {
      return found.isCorrect ? "hit" : "miss";
    }
    if (this.currentRound.status !== "in_progress") {
      return "disabled";
    }
    return "default";
  }

  private paintKeyState(
    visual: KeyButtonVisual,
    state: "default" | "pressed" | "hit" | "miss" | "disabled"
  ): void {
    const { bg, label, width, height } = visual;
    const radius = height / 2;
    bg.clear();

    if (state === "pressed") {
      bg.fillStyle(0xd82b6c, 1);
      bg.fillRoundedRect(-width / 2, -height / 2, width, height, radius);
      label.setColor("#ffffff");
      return;
    }

    if (state === "hit") {
      bg.fillStyle(0xe0f7fa, 1);
      bg.fillRoundedRect(-width / 2, -height / 2, width, height, radius);
      bg.lineStyle(2, 0x006874, 1);
      bg.strokeRoundedRect(-width / 2, -height / 2, width, height, radius);
      label.setColor("#006874");
      return;
    }

    if (state === "miss") {
      bg.fillStyle(0xf1f5f4, 1);
      bg.fillRoundedRect(-width / 2, -height / 2, width, height, radius);
      bg.lineStyle(1, 0xe8edeb, 1);
      bg.strokeRoundedRect(-width / 2, -height / 2, width, height, radius);
      label.setColor("#b8c4c2");
      return;
    }

    if (state === "disabled") {
      bg.fillStyle(0xf9fbfa, 1);
      bg.fillRoundedRect(-width / 2, -height / 2, width, height, radius);
      bg.lineStyle(1, 0xe8edeb, 1);
      bg.strokeRoundedRect(-width / 2, -height / 2, width, height, radius);
      label.setColor("#889397");
      return;
    }

    bg.fillStyle(0xffffff, 1);
    bg.fillRoundedRect(-width / 2, -height / 2, width, height, radius);
    bg.lineStyle(1.5, 0x889397, 1);
    bg.strokeRoundedRect(-width / 2, -height / 2, width, height, radius);
    label.setColor("#001e2b");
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
    if (!visual) return;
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

  private applyRoundState(round: RoundView | null): void {
    const previousWrong = this.currentRound?.wrongGuesses ?? 0;
    const previousId = this.currentRound?.id ?? null;
    this.currentRound = round;

    if (!round) {
      this.characterDisplay.reset();
      this.categoryGroup?.removeAll(true);
      this.slotsGroup?.removeAll(true);
      this.nextRoundCta?.setVisible(false);
      this.statusBanner?.setText("Loading your Round...");
      for (const visual of this.keyButtons.values()) {
        this.paintKeyState(visual, "disabled");
      }
      return;
    }

    if (round.status === "won") {
      this.characterDisplay.setWrongGuesses(round.wrongGuesses);
      this.characterDisplay.playWin();
      this.nextRoundCta?.setVisible(true);
    } else if (round.status === "lost") {
      // Only show full 6-part dizzy reaction if all 6 misses were reached;
      // if ended early via Reveal Word, show actual missed count!
      if (round.wrongGuesses >= round.maxWrongGuesses) {
        this.characterDisplay.playLoss();
      } else {
        this.characterDisplay.setWrongGuesses(round.wrongGuesses);
      }
      this.nextRoundCta?.setVisible(true);
    } else {
      this.nextRoundCta?.setVisible(false);
      this.characterDisplay.setWrongGuesses(round.wrongGuesses);
      if (previousId === round.id && round.wrongGuesses > previousWrong) {
        EventBus.emit("gallows-miss-animated", {
          wrongGuesses: round.wrongGuesses,
        });
      }
    }

    const remaining = Math.max(0, round.maxWrongGuesses - round.wrongGuesses);
    this.missesBadgeText?.setText(
      `${remaining} of ${round.maxWrongGuesses} chances left`
    );

    this.renderCategoryBadge(round);
    this.renderWordSlots(round);
    this.renderStatusBanner(round);

    for (const visual of this.keyButtons.values()) {
      this.paintKeyState(visual, this.getLetterState(visual.letter));
    }
  }

  private renderCategoryBadge(round: RoundView): void {
    if (!this.categoryGroup) return;
    this.categoryGroup.removeAll(true);

    const color = CATEGORY_COLORS[round.category] ?? 0x6e2cf2;
    const upperLabel = `CATEGORY: ${round.category.toUpperCase()}  ·  ${round.letterCount} LETTERS`;

    const text = this.add.text(10, 6, upperLabel, {
      fontFamily: UI_FONT,
      fontSize: "11px",
      fontStyle: "700",
      color: "#ffffff",
    });

    const bg = this.add.graphics();
    bg.fillStyle(color, 1);
    bg.fillRoundedRect(0, 0, text.width + 20, text.height + 12, 4);

    this.categoryGroup.add([bg, text]);
  }

  private renderWordSlots(round: RoundView): void {
    if (!this.slotsGroup) return;
    this.slotsGroup.removeAll(true);

    const count = round.letterCount;
    const maxAreaWidth = 505;
    const gap = 8;
    const slotWidth = Math.min(
      52,
      Math.floor((maxAreaWidth - gap * (count - 1)) / count)
    );
    const slotHeight = 62;

    const fullChars = round.revealedWord ? [...round.revealedWord] : null;

    for (let i = 0; i < count; i++) {
      const x = i * (slotWidth + gap);
      const revealed = round.maskedLetters[i];
      const fallbackChar = fullChars ? fullChars[i] : "";
      const displayChar =
        revealed ?? (round.status !== "in_progress" ? fallbackChar : "");
      const wasUnrevealedOnLoss = !revealed && round.status === "lost";

      const box = this.add.graphics();
      if (revealed) {
        box.fillStyle(0xe0f7fa, 1);
        box.lineStyle(2, 0x006874, 1);
      } else if (wasUnrevealedOnLoss) {
        box.fillStyle(0xfff0f5, 1);
        box.lineStyle(2, 0xff4d8d, 1);
      } else {
        box.fillStyle(0xf9fbfa, 1);
        box.lineStyle(2, 0x001e2b, 1);
      }
      box.fillRoundedRect(x, 0, slotWidth, slotHeight, 8);
      box.strokeRoundedRect(x, 0, slotWidth, slotHeight, 8);

      const charText = this.add
        .text(x + slotWidth / 2, slotHeight / 2, displayChar, {
          fontFamily: UI_FONT,
          fontSize: count >= 9 ? "24px" : "28px",
          fontStyle: "700",
          color: wasUnrevealedOnLoss ? "#c21e5c" : "#001e2b",
        })
        .setOrigin(0.5, 0.5);

      this.slotsGroup.add([box, charText]);
    }
  }

  private renderStatusBanner(round: RoundView): void {
    if (!this.statusBanner) return;

    if (round.status === "won") {
      const spare = Math.max(0, round.maxWrongGuesses - round.wrongGuesses);
      this.statusBanner.setColor("#006874");
      this.statusBanner.setText(
        `You solved ${round.revealedWord}! +${round.pointsEarned} pts = (${round.letterCount} × 10) + (${spare} spare × 5)`
      );
      return;
    }

    if (round.status === "lost") {
      this.statusBanner.setColor("#c21e5c");
      this.statusBanner.setText(
        `Nice try! The secret Word was ${round.revealedWord}. (0 pts — your Score never goes down!)`
      );
      return;
    }

    this.statusBanner.setColor("#3d4f58");
    if (round.guessedLetters.length === 0) {
      this.statusBanner.setText(
        "Pick a letter pill below or press A–Z on your keyboard to make your first Guess!"
      );
    } else {
      const last = round.guessedLetters[round.guessedLetters.length - 1];
      this.statusBanner.setText(
        last.isCorrect
          ? `Nice hit! '${last.letter}' is in the secret Word.`
          : `Nope, no '${last.letter}' — 1 part added to the Gallows.`
      );
    }
  }
}
