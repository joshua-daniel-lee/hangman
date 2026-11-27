import * as Phaser from "phaser";
import type { AnimalAvatarId } from "@/shared/avatars";
import { SNOWMAN_CANVAS_HEIGHT } from "../assets/ArtProcessor";
import type { CharacterDisplay } from "./CharacterDisplay";
import {
  PHASER_UI_FONT,
  prefersReducedMotion,
  renderPhaserAvatar,
} from "./PhaserAvatarRenderer";

const DEEP_TEAL_INK = 0x003b44;
const LAGOON_TEAL = 0x008b99;
const TEAL_SOFT = 0xd9f7fa;
const STRAWBERRY_PINK = 0xff4d8d;

export class SnowmanDisplay implements CharacterDisplay {
  private scene?: Phaser.Scene;
  private rootContainer?: Phaser.GameObjects.Container;
  private snowPadGraphics?: Phaser.GameObjects.Graphics;
  private characterContainer?: Phaser.GameObjects.Container;
  private fallbackGraphics?: Phaser.GameObjects.Graphics;
  private sparkleGraphics?: Phaser.GameObjects.Graphics;
  private partSprites: Phaser.GameObjects.Image[] = [];
  private guidedAnimalNode?: Phaser.GameObjects.Container;
  private speechContainer?: Phaser.GameObjects.Container;
  private speechBg?: Phaser.GameObjects.Graphics;
  private speechText?: Phaser.GameObjects.Text;
  private activeTween?: Phaser.Tweens.Tween;
  private animalTween?: Phaser.Tweens.Tween;

  private currentCount = 0;
  private mood: "neutral" | "won" | "lost" = "neutral";
  private displayHeightPx: number;

  constructor(displayHeightPx = 340) {
    this.displayHeightPx = displayHeightPx;
  }

  mount(scene: Phaser.Scene, x: number, y: number): void {
    this.scene = scene;
    this.rootContainer = scene.add.container(x, y);

    this.snowPadGraphics = scene.add.graphics();
    this.characterContainer = scene.add.container(0, 10);
    this.fallbackGraphics = scene.add.graphics();
    this.sparkleGraphics = scene.add.graphics();

    this.characterContainer.add(this.fallbackGraphics);
    this.rootContainer.add([
      this.snowPadGraphics,
      this.characterContainer,
      this.sparkleGraphics,
    ]);

    this.setupPartSprites(scene);
    this.setupSpeechBubble(scene);
    this.drawSnowMound();
    this.redrawSnowman();
  }

  private setupPartSprites(scene: Phaser.Scene): void {
    this.partSprites = [];
    const scale = this.displayHeightPx / SNOWMAN_CANVAS_HEIGHT;

    const allLoaded = [1, 2, 3, 4, 5, 6].every((i) =>
      scene.textures.exists(`snowman-part-${i}`)
    );
    if (!allLoaded) return;

    for (let i = 1; i <= 6; i++) {
      const sprite = scene.add
        .image(0, 0, `snowman-part-${i}`)
        .setScale(scale)
        .setVisible(false);
      this.characterContainer?.add(sprite);
      this.partSprites.push(sprite);
    }
  }

  private setupSpeechBubble(scene: Phaser.Scene): void {
    this.speechContainer = scene.add.container(
      0,
      -this.displayHeightPx * 0.47
    );
    this.speechBg = scene.add.graphics();
    this.speechText = scene.add
      .text(0, 0, "", {
        fontFamily: PHASER_UI_FONT,
        fontSize: "16px",
        fontStyle: "700",
        color: "#003b44",
        align: "center",
        wordWrap: { width: 320 },
      })
      .setOrigin(0.5, 0.5);

    this.speechContainer.add([this.speechBg, this.speechText]);
    this.speechContainer.setVisible(false);
    this.rootContainer?.add(this.speechContainer);
  }

  showSpeechBubble(message: string): void {
    if (
      !this.speechContainer ||
      !this.speechBg ||
      !this.speechText ||
      !this.scene
    ) {
      return;
    }
    this.speechText.setText(message);
    const w = Math.max(180, this.speechText.width + 32);
    const h = Math.max(46, this.speechText.height + 22);

    this.speechBg.clear();
    this.speechBg.fillStyle(0xffffff, 0.98);
    this.speechBg.lineStyle(2.5, STRAWBERRY_PINK, 1);
    this.speechBg.fillRoundedRect(-w / 2, -h / 2, w, h, 16);
    this.speechBg.strokeRoundedRect(-w / 2, -h / 2, w, h, 16);

    this.speechContainer.setVisible(true);
    if (!prefersReducedMotion()) {
      this.speechContainer.setScale(0.86);
      this.scene.tweens.add({
        targets: this.speechContainer,
        scale: 1,
        duration: 210,
        ease: "Back.easeOut",
      });
    } else {
      this.speechContainer.setScale(1);
    }
  }

  hideSpeechBubble(): void {
    this.speechContainer?.setVisible(false);
  }

  private drawSnowMound(): void {
    if (!this.snowPadGraphics) return;
    const g = this.snowPadGraphics;
    g.clear();

    const baseY = this.displayHeightPx * 0.43;
    g.fillStyle(TEAL_SOFT, 0.9);
    g.lineStyle(2.5, LAGOON_TEAL, 0.7);
    g.fillEllipse(0, baseY, 270, 44);
    g.strokeEllipse(0, baseY, 270, 44);

    g.fillStyle(0xffffff, 0.92);
    g.fillEllipse(0, baseY - 3, 236, 30);
  }

  private drawGhostSilhouette(g: Phaser.GameObjects.Graphics): void {
    // Subtle dotted snow-blueprint guide when 0 parts are built so kids see what they are building!
    if (this.currentCount > 0 || this.mood === "lost") return;
    g.lineStyle(2, LAGOON_TEAL, 0.28);
    g.strokeCircle(0, 82, 54);
    g.strokeCircle(0, 10, 40);
    g.strokeCircle(0, -50, 32);
  }

  private drawVectorFallback(g: Phaser.GameObjects.Graphics): void {
    g.lineStyle(3, DEEP_TEAL_INK, 1);
    if (this.currentCount >= 1) {
      g.fillStyle(0xe8fcfd, 1);
      g.fillCircle(0, 86, 56);
      g.strokeCircle(0, 86, 56);
    }
    if (this.currentCount >= 2) {
      g.fillStyle(0xe8fcfd, 1);
      g.fillCircle(0, 12, 42);
      g.strokeCircle(0, 12, 42);
      g.fillStyle(STRAWBERRY_PINK, 1);
      g.fillRoundedRect(-36, -24, 72, 16, 8);
    }
    if (this.currentCount >= 3) {
      g.fillStyle(0xe8fcfd, 1);
      g.fillCircle(0, -52, 34);
      g.strokeCircle(0, -52, 34);
    }
    if (this.currentCount >= 4) {
      g.fillStyle(LAGOON_TEAL, 1);
      g.fillRoundedRect(-34, -98, 68, 28, 12);
      g.fillStyle(STRAWBERRY_PINK, 1);
      g.fillCircle(0, -106, 10);
    }
    if (this.currentCount >= 5) {
      g.lineStyle(6, 0x8d5b3c, 1);
      g.lineBetween(-40, 2, -84, -28);
    }
    if (this.currentCount >= 6) {
      g.lineStyle(6, 0x8d5b3c, 1);
      g.lineBetween(40, 2, 84, -28);
    }
  }

  private redrawSnowman(): void {
    if (!this.sparkleGraphics) return;
    this.sparkleGraphics.clear();

    if (this.partSprites.length === 6) {
      this.fallbackGraphics?.clear();
      if (this.fallbackGraphics) {
        this.drawGhostSilhouette(this.fallbackGraphics);
      }
      // Paired 1-to-1 with Recipe 4 (04-draw-snowman-stage.pseudo.md)
      this.partSprites.forEach((sprite, idx) => {
        sprite.setVisible(idx + 1 <= this.currentCount);
      });
    } else if (this.fallbackGraphics) {
      this.fallbackGraphics.clear();
      this.drawGhostSilhouette(this.fallbackGraphics);
      this.drawVectorFallback(this.fallbackGraphics);
    }

    if (this.mood === "won") {
      const sg = this.sparkleGraphics;
      const sparkles = [
        { x: -120, y: -96, color: STRAWBERRY_PINK, r: 7 },
        { x: 120, y: -90, color: LAGOON_TEAL, r: 7 },
        { x: -132, y: 10, color: LAGOON_TEAL, r: 6 },
        { x: 132, y: 16, color: STRAWBERRY_PINK, r: 7 },
      ];
      for (const s of sparkles) {
        sg.fillStyle(s.color, 1);
        sg.fillCircle(s.x, s.y, s.r);
      }
    }
  }

  private clearGuidedAnimal(): void {
    if (this.animalTween) {
      this.animalTween.stop();
      this.animalTween = undefined;
    }
    if (this.guidedAnimalNode) {
      this.guidedAnimalNode.destroy(true);
      this.guidedAnimalNode = undefined;
    }
  }

  private clearTween(): void {
    if (this.activeTween) {
      this.activeTween.stop();
      this.activeTween = undefined;
    }
    if (this.characterContainer) {
      this.characterContainer.setPosition(0, 10);
      this.characterContainer.setAngle(0);
    }
    this.clearGuidedAnimal();
  }

  setBuiltParts(count: number): void {
    const clamped = Math.max(0, Math.min(6, count));
    const grew = clamped > this.currentCount;
    this.currentCount = clamped;
    this.mood = "neutral";
    this.clearTween();
    this.redrawSnowman();

    if (
      grew &&
      this.scene &&
      this.characterContainer &&
      !prefersReducedMotion()
    ) {
      this.activeTween = this.scene.tweens.add({
        targets: this.characterContainer,
        y: { from: -4, to: 10 },
        duration: 220,
        ease: "Bounce.easeOut",
      });
    }
  }

  playMissWobble(): void {
    if (
      this.currentCount === 0 ||
      !this.scene ||
      !this.characterContainer ||
      prefersReducedMotion()
    ) {
      return;
    }
    this.clearTween();
    this.activeTween = this.scene.tweens.add({
      targets: this.characterContainer,
      x: { from: -5, to: 5 },
      duration: 55,
      yoyo: true,
      repeat: 2,
      onComplete: () => {
        this.characterContainer?.setPosition(0, 10);
      },
    });
  }

  playWin(): void {
    // Solving the Word completes all 6 parts of your Snowman!
    this.currentCount = 6;
    this.mood = "won";
    this.clearTween();
    this.redrawSnowman();
    this.showSpeechBubble("Woohoo! You built the whole Snowman!");
    if (this.scene && this.characterContainer && !prefersReducedMotion()) {
      this.activeTween = this.scene.tweens.add({
        targets: this.characterContainer,
        y: -4,
        duration: 240,
        yoyo: true,
        repeat: 3,
        ease: "Sine.easeOut",
      });
    }
  }

  playLoss(avatarId: AnimalAvatarId = "panda"): void {
    // Keep only the parts built so far (0..5) — full Snowman is earned by solving the Word!
    this.mood = "lost";
    this.clearTween();
    this.redrawSnowman();
    this.showSpeechBubble(
      this.currentCount > 0
        ? `Built ${this.currentCount} of 6 parts! Let's finish the next one!`
        : "Out of chances! Let's build the next Snowman!"
    );

    if (this.scene && this.rootContainer) {
      const animalY = this.displayHeightPx * 0.36;
      const animal = renderPhaserAvatar(
        this.scene,
        122,
        animalY,
        avatarId,
        28
      );
      this.rootContainer.add(animal);
      this.guidedAnimalNode = animal;

      if (!prefersReducedMotion()) {
        this.animalTween = this.scene.tweens.add({
          targets: animal,
          y: { from: animalY, to: animalY - 10 },
          duration: 360,
          yoyo: true,
          repeat: 1,
          ease: "Sine.easeInOut",
        });
      }
    }
  }

  reset(): void {
    this.currentCount = 0;
    this.mood = "neutral";
    this.hideSpeechBubble();
    this.clearTween();
    this.redrawSnowman();
  }

  destroy(): void {
    this.clearTween();
    this.rootContainer?.destroy(true);
  }
}
