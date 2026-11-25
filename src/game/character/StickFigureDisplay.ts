import * as Phaser from "phaser";
import type { CharacterDisplay } from "./CharacterDisplay";

const INK_TEAL = 0x001e2b;
const TEAL_MID = 0x006874;
const STRAWBERRY_PINK = 0xff4d8d;

export class StickFigureDisplay implements CharacterDisplay {
  private scene?: Phaser.Scene;
  private rootContainer?: Phaser.GameObjects.Container;
  private standGraphics?: Phaser.GameObjects.Graphics;
  private figureContainer?: Phaser.GameObjects.Container;
  private figureGraphics?: Phaser.GameObjects.Graphics;
  private confettiGraphics?: Phaser.GameObjects.Graphics;
  private activeTween?: Phaser.Tweens.Tween;
  private currentCount = 0;
  private mood: "neutral" | "won" | "lost" = "neutral";

  mount(scene: Phaser.Scene, x: number, y: number): void {
    this.scene = scene;
    this.rootContainer = scene.add.container(x, y);

    this.standGraphics = scene.add.graphics();
    this.figureContainer = scene.add.container(0, 0);
    this.figureGraphics = scene.add.graphics();
    this.confettiGraphics = scene.add.graphics();

    this.figureContainer.add(this.figureGraphics);
    this.rootContainer.add([
      this.standGraphics,
      this.figureContainer,
      this.confettiGraphics,
    ]);

    this.drawGallowsStand();
    this.redrawFigure();
  }

  private drawGallowsStand(): void {
    if (!this.standGraphics) return;
    const g = this.standGraphics;
    g.clear();

    // Soft ground pill shadow
    g.fillStyle(0xf1f5f4, 1);
    g.fillRoundedRect(-95, 118, 190, 14, 7);

    // Wooden Gallows structure in Deep Teal ink (always visible at 0 misses)
    g.lineStyle(6, INK_TEAL, 1);
    // Base beam
    g.beginPath();
    g.moveTo(-80, 118);
    g.lineTo(75, 118);
    // Vertical post
    g.moveTo(-48, 118);
    g.lineTo(-48, -110);
    // Top crossbeam
    g.lineTo(36, -110);
    // Short rope hook
    g.lineStyle(3, TEAL_MID, 1);
    g.lineTo(36, -82);
    g.strokePath();

    // Corner brace
    g.lineStyle(4, INK_TEAL, 1);
    g.beginPath();
    g.moveTo(-48, -76);
    g.lineTo(-16, -110);
    g.strokePath();
  }

  private redrawFigure(): void {
    if (!this.figureGraphics || !this.confettiGraphics) return;
    const g = this.figureGraphics;
    g.clear();
    this.confettiGraphics.clear();

    const cx = 36;
    const headY = -60;
    const headRadius = 21;

    g.lineStyle(4.5, INK_TEAL, 1);

    // Part 1: Head
    if (this.currentCount >= 1 || this.mood === "won") {
      g.fillStyle(0xffffff, 1);
      g.fillCircle(cx, headY, headRadius);
      g.strokeCircle(cx, headY, headRadius);
      this.drawFace(g, cx, headY);
    }

    // Part 2: Body / Torso
    if (this.currentCount >= 2 || this.mood === "won") {
      g.lineStyle(4.5, INK_TEAL, 1);
      g.beginPath();
      g.moveTo(cx, headY + headRadius);
      g.lineTo(cx, 24);
      g.strokePath();
    }

    // Part 3: Left Arm
    if (this.currentCount >= 3 || this.mood === "won") {
      g.beginPath();
      g.moveTo(cx, -22);
      if (this.mood === "won") {
        // Raised cheering arm!
        g.lineTo(cx - 30, -52);
      } else {
        g.lineTo(cx - 28, 6);
      }
      g.strokePath();
    }

    // Part 4: Right Arm
    if (this.currentCount >= 4 || this.mood === "won") {
      g.beginPath();
      g.moveTo(cx, -22);
      if (this.mood === "won") {
        g.lineTo(cx + 30, -52);
      } else {
        g.lineTo(cx + 28, 6);
      }
      g.strokePath();
    }

    // Part 5: Left Leg
    if (this.currentCount >= 5 || this.mood === "won") {
      g.beginPath();
      g.moveTo(cx, 24);
      g.lineTo(cx - 24, 72);
      g.strokePath();
    }

    // Part 6: Right Leg
    if (this.currentCount >= 6 || this.mood === "won") {
      g.beginPath();
      g.moveTo(cx, 24);
      g.lineTo(cx + 24, 72);
      g.strokePath();
    }

    if (this.mood === "won") {
      // Celebratory Strawberry Pink & Teal sparkles
      const cg = this.confettiGraphics;
      const dots = [
        { x: cx - 44, y: -88, color: STRAWBERRY_PINK, r: 5 },
        { x: cx + 48, y: -84, color: TEAL_MID, r: 4 },
        { x: cx - 50, y: -25, color: TEAL_MID, r: 4 },
        { x: cx + 52, y: -20, color: STRAWBERRY_PINK, r: 5 },
        { x: cx, y: -102, color: STRAWBERRY_PINK, r: 4 },
      ];
      for (const dot of dots) {
        cg.fillStyle(dot.color, 1);
        cg.fillCircle(dot.x, dot.y, dot.r);
      }
    }
  }

  private drawFace(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number
  ): void {
    if (this.mood === "won") {
      // Cheerful eyes + big smile
      g.fillStyle(INK_TEAL, 1);
      g.fillCircle(cx - 7, cy - 4, 2.5);
      g.fillCircle(cx + 7, cy - 4, 2.5);
      g.lineStyle(2.5, STRAWBERRY_PINK, 1);
      g.beginPath();
      g.arc(cx, cy + 1, 9, Phaser.Math.DegToRad(15), Phaser.Math.DegToRad(165), false);
      g.strokePath();
      return;
    }

    if (this.mood === "lost") {
      // Silly kid-friendly dizzy swirl/star eyes + surprised "o" mouth (nothing scary!)
      g.lineStyle(2.2, STRAWBERRY_PINK, 1);
      g.strokeCircle(cx - 7, cy - 4, 4);
      g.strokeCircle(cx + 7, cy - 4, 4);
      g.fillStyle(INK_TEAL, 1);
      g.fillCircle(cx - 6, cy - 5, 1.5);
      g.fillCircle(cx + 8, cy - 3, 1.5);
      g.lineStyle(2.2, INK_TEAL, 1);
      g.strokeCircle(cx, cy + 7, 4);
      return;
    }

    // Friendly attentive face during active Round
    g.fillStyle(INK_TEAL, 1);
    g.fillCircle(cx - 6, cy - 4, 2.2);
    g.fillCircle(cx + 6, cy - 4, 2.2);
    g.lineStyle(2, INK_TEAL, 1);
    g.beginPath();
    if (this.currentCount >= 4) {
      // Slightly nervous squiggle at 4-5 misses
      g.moveTo(cx - 6, cy + 7);
      g.lineTo(cx + 6, cy + 7);
    } else {
      g.arc(cx, cy + 2, 6, Phaser.Math.DegToRad(25), Phaser.Math.DegToRad(155), false);
    }
    g.strokePath();
  }

  private clearTween(): void {
    if (this.activeTween) {
      this.activeTween.stop();
      this.activeTween = undefined;
    }
    if (this.figureContainer) {
      this.figureContainer.setPosition(0, 0);
      this.figureContainer.setAngle(0);
    }
  }

  setWrongGuesses(count: number): void {
    const clamped = Math.max(0, Math.min(6, count));
    const grew = clamped > this.currentCount;
    this.currentCount = clamped;
    this.mood = "neutral";
    this.clearTween();
    this.redrawFigure();

    if (grew && this.scene && this.figureContainer) {
      this.activeTween = this.scene.tweens.add({
        targets: this.figureContainer,
        x: { from: -4, to: 4 },
        duration: 55,
        yoyo: true,
        repeat: 2,
        onComplete: () => {
          this.figureContainer?.setPosition(0, 0);
        },
      });
    }
  }

  playWin(): void {
    this.mood = "won";
    this.clearTween();
    this.redrawFigure();
    if (this.scene && this.figureContainer) {
      this.activeTween = this.scene.tweens.add({
        targets: this.figureContainer,
        y: -12,
        duration: 240,
        yoyo: true,
        repeat: 2,
        ease: "Sine.easeOut",
      });
    }
  }

  playLoss(): void {
    this.currentCount = Math.max(this.currentCount, 6);
    this.mood = "lost";
    this.clearTween();
    this.redrawFigure();
    if (this.scene && this.figureContainer) {
      // Playful dizzy wobble
      this.activeTween = this.scene.tweens.add({
        targets: this.figureContainer,
        angle: { from: -5, to: 5 },
        duration: 120,
        yoyo: true,
        repeat: 3,
        onComplete: () => {
          this.figureContainer?.setAngle(0);
        },
      });
    }
  }

  reset(): void {
    this.currentCount = 0;
    this.mood = "neutral";
    this.clearTween();
    this.redrawFigure();
  }

  destroy(): void {
    this.clearTween();
    this.rootContainer?.destroy(true);
  }
}
