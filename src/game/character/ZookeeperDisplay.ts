import * as Phaser from "phaser";
import type { AnimalAvatarId } from "@/shared/avatars";
import type { CharacterDisplay } from "./CharacterDisplay";
import { prefersReducedMotion, renderPhaserAvatar } from "./PhaserAvatarRenderer";
import {
  ZOOKEEPER_PART_ZONES,
  ZOOKEEPER_SHEET_HEIGHT,
  ZOOKEEPER_SHEET_WIDTH,
} from "./zookeeperZones";

const DEEP_TEAL_INK = 0x003b44;
const LAGOON_TEAL = 0x008b99;
const TEAL_SOFT = 0xd9f7fa;
const STRAWBERRY_PINK = 0xff4d8d;
const PINK_SOFT = 0xfff0f6;
const KHAKI_WARM = 0xf4d58d;
const KHAKI_DARK = 0xc99e46;
const SKIN_WARM = 0xffd6b0;

export class ZookeeperDisplay implements CharacterDisplay {
  private scene?: Phaser.Scene;
  private rootContainer?: Phaser.GameObjects.Container;
  private backdropGraphics?: Phaser.GameObjects.Graphics;
  private characterContainer?: Phaser.GameObjects.Container;
  private vectorGraphics?: Phaser.GameObjects.Graphics;
  private confettiGraphics?: Phaser.GameObjects.Graphics;
  private guidedAnimalNode?: Phaser.GameObjects.Container;
  private imageParts: Phaser.GameObjects.Image[] = [];
  private speechContainer?: Phaser.GameObjects.Container;
  private speechBg?: Phaser.GameObjects.Graphics;
  private speechText?: Phaser.GameObjects.Text;
  private activeTween?: Phaser.Tweens.Tween;
  private animalTween?: Phaser.Tweens.Tween;
  private currentCount = 0;
  private mood: "neutral" | "won" | "lost" = "neutral";
  private renderMode: "vector" | "single-sheet" | "layers" = "vector";

  mount(scene: Phaser.Scene, x: number, y: number): void {
    this.scene = scene;
    this.rootContainer = scene.add.container(x, y);

    this.backdropGraphics = scene.add.graphics();
    this.characterContainer = scene.add.container(0, 14);
    this.vectorGraphics = scene.add.graphics();
    this.confettiGraphics = scene.add.graphics();

    this.characterContainer.add(this.vectorGraphics);
    this.rootContainer.add([
      this.backdropGraphics,
      this.characterContainer,
      this.confettiGraphics,
    ]);

    this.setupSpeechBubble(scene);
    this.setupImageSpritesIfLoaded(scene);
    this.drawZooArchway();
    this.redrawCharacter();
  }

  private setupImageSpritesIfLoaded(scene: Phaser.Scene): void {
    this.imageParts = [];
    const displayScale = 215 / ZOOKEEPER_SHEET_HEIGHT;

    if (
      ZOOKEEPER_PART_ZONES.every((z) =>
        scene.textures.exists(`zookeeper-part-${z.partNumber}`)
      )
    ) {
      this.renderMode = "layers";
      for (const zone of ZOOKEEPER_PART_ZONES) {
        const img = scene.add
          .image(0, -10, `zookeeper-part-${zone.partNumber}`)
          .setScale(displayScale)
          .setVisible(false);
        this.characterContainer?.add(img);
        this.imageParts.push(img);
      }
      return;
    }

    if (scene.textures.exists("zookeeper-full")) {
      this.renderMode = "single-sheet";
      for (const zone of ZOOKEEPER_PART_ZONES) {
        const img = scene.add
          .image(0, -10, "zookeeper-full")
          .setOrigin(0.5, 0.5)
          .setCrop(zone.x, zone.y, zone.width, zone.height)
          .setScale(displayScale)
          .setVisible(false);
        img.setSize(ZOOKEEPER_SHEET_WIDTH, ZOOKEEPER_SHEET_HEIGHT);
        this.characterContainer?.add(img);
        this.imageParts.push(img);
      }
    }
  }

  private setupSpeechBubble(scene: Phaser.Scene): void {
    this.speechContainer = scene.add.container(0, -124);
    this.speechBg = scene.add.graphics();
    this.speechText = scene.add
      .text(0, 0, "", {
        fontFamily:
          '"Euclid Circular A", "Plus Jakarta Sans", -apple-system, sans-serif',
        fontSize: "12px",
        fontStyle: "700",
        color: "#003b44",
        align: "center",
        wordWrap: { width: 190 },
      })
      .setOrigin(0.5, 0.5);

    this.speechContainer.add([this.speechBg, this.speechText]);
    this.speechContainer.setVisible(false);
    this.rootContainer?.add(this.speechContainer);
  }

  showSpeechBubble(message: string): void {
    if (!this.speechContainer || !this.speechBg || !this.speechText || !this.scene) {
      return;
    }
    this.speechText.setText(message);
    const w = Math.max(120, this.speechText.width + 24);
    const h = Math.max(34, this.speechText.height + 16);

    this.speechBg.clear();
    this.speechBg.fillStyle(0xffffff, 1);
    this.speechBg.lineStyle(2, STRAWBERRY_PINK, 1);
    this.speechBg.fillRoundedRect(-w / 2, -h / 2, w, h, 12);
    this.speechBg.strokeRoundedRect(-w / 2, -h / 2, w, h, 12);

    this.speechContainer.setVisible(true);
    if (!prefersReducedMotion()) {
      this.speechContainer.setScale(0.85);
      this.scene.tweens.add({
        targets: this.speechContainer,
        scale: 1,
        duration: 200,
        ease: "Back.easeOut",
      });
    } else {
      this.speechContainer.setScale(1);
    }
  }

  hideSpeechBubble(): void {
    this.speechContainer?.setVisible(false);
  }

  private drawZooArchway(): void {
    if (!this.backdropGraphics || !this.scene) return;
    const g = this.backdropGraphics;
    g.clear();

    g.fillStyle(TEAL_SOFT, 1);
    g.fillEllipse(0, 108, 195, 28);

    g.lineStyle(5, LAGOON_TEAL, 1);
    g.beginPath();
    g.moveTo(-82, 106);
    g.lineTo(-82, -96);
    g.moveTo(82, 106);
    g.lineTo(82, -96);
    g.strokePath();

    g.fillStyle(PINK_SOFT, 1);
    g.lineStyle(3, STRAWBERRY_PINK, 1);
    g.fillRoundedRect(-92, -116, 184, 28, 14);
    g.strokeRoundedRect(-92, -116, 184, 28, 14);
  }

  private drawSafariHat(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(KHAKI_WARM, 1);
    g.lineStyle(3, DEEP_TEAL_INK, 1);
    g.fillEllipse(0, -64, 84, 18);
    g.strokeEllipse(0, -64, 84, 18);
    g.fillRoundedRect(-26, -90, 52, 28, 12);
    g.strokeRoundedRect(-26, -90, 52, 28, 12);
    g.fillStyle(STRAWBERRY_PINK, 1);
    g.fillRect(-25, -70, 50, 6);
  }

  private drawZookeeperHead(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(SKIN_WARM, 1);
    g.lineStyle(3, DEEP_TEAL_INK, 1);
    g.fillCircle(0, -40, 22);
    g.strokeCircle(0, -40, 22);

    g.fillStyle(STRAWBERRY_PINK, 0.35);
    g.fillCircle(-11, -36, 4.5);
    g.fillCircle(11, -36, 4.5);

    g.fillStyle(DEEP_TEAL_INK, 1);
    g.fillCircle(-7, -43, 2.5);
    g.fillCircle(7, -43, 2.5);

    g.lineStyle(2.5, DEEP_TEAL_INK, 1);
    g.beginPath();
    g.arc(
      0,
      -38,
      8,
      Phaser.Math.DegToRad(20),
      Phaser.Math.DegToRad(160),
      false
    );
    g.strokePath();
  }

  private drawVestTorso(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(LAGOON_TEAL, 1);
    g.lineStyle(3, DEEP_TEAL_INK, 1);
    g.fillRoundedRect(-24, -16, 48, 56, 10);
    g.strokeRoundedRect(-24, -16, 48, 56, 10);

    g.fillStyle(KHAKI_WARM, 1);
    g.fillRoundedRect(-22, -14, 16, 52, 4);
    g.fillRoundedRect(6, -14, 16, 52, 4);
    g.strokeRoundedRect(-22, -14, 16, 52, 4);
    g.strokeRoundedRect(6, -14, 16, 52, 4);

    g.fillStyle(STRAWBERRY_PINK, 1);
    g.fillCircle(14, 0, 5);
  }

  private drawLeftArm(g: Phaser.GameObjects.Graphics): void {
    const waveUp = this.mood === "won" || this.mood === "lost";
    g.lineStyle(10, LAGOON_TEAL, 1);
    g.beginPath();
    g.moveTo(-24, -6);
    g.lineTo(-52, waveUp ? -30 : 16);
    g.strokePath();

    g.fillStyle(SKIN_WARM, 1);
    g.lineStyle(2.5, DEEP_TEAL_INK, 1);
    g.fillCircle(-54, waveUp ? -32 : 18, 7);
    g.strokeCircle(-54, waveUp ? -32 : 18, 7);
  }

  private drawRightArmWithBucket(g: Phaser.GameObjects.Graphics): void {
    g.lineStyle(10, LAGOON_TEAL, 1);
    g.beginPath();
    g.moveTo(24, -6);
    g.lineTo(52, 16);
    g.strokePath();

    g.fillStyle(SKIN_WARM, 1);
    g.lineStyle(2.5, DEEP_TEAL_INK, 1);
    g.fillCircle(54, 18, 7);
    g.strokeCircle(54, 18, 7);

    g.fillStyle(STRAWBERRY_PINK, 1);
    g.fillRoundedRect(42, 24, 24, 22, 5);
    g.strokeRoundedRect(42, 24, 24, 22, 5);
  }

  private drawSafariBoots(g: Phaser.GameObjects.Graphics): void {
    g.lineStyle(9, KHAKI_DARK, 1);
    g.beginPath();
    g.moveTo(-12, 40);
    g.lineTo(-14, 78);
    g.moveTo(12, 40);
    g.lineTo(14, 78);
    g.strokePath();

    g.fillStyle(DEEP_TEAL_INK, 1);
    g.fillRoundedRect(-24, 76, 18, 14, 5);
    g.fillRoundedRect(6, 76, 18, 14, 5);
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

  private redrawCharacter(): void {
    if (!this.confettiGraphics) return;
    this.confettiGraphics.clear();

    if (this.renderMode !== "vector" && this.imageParts.length === 6) {
      this.vectorGraphics?.clear();
      this.imageParts.forEach((img, idx) => {
        img.setVisible(idx + 1 <= this.currentCount);
      });
    } else if (this.vectorGraphics) {
      const g = this.vectorGraphics;
      g.clear();
      // Paired 1-to-1 with Recipe 4 (04-draw-zookeeper-stage.pseudo.md)
      if (this.currentCount >= 1) this.drawSafariHat(g);
      if (this.currentCount >= 2) this.drawZookeeperHead(g);
      if (this.currentCount >= 3) this.drawVestTorso(g);
      if (this.currentCount >= 4) this.drawLeftArm(g);
      if (this.currentCount >= 5) this.drawRightArmWithBucket(g);
      if (this.currentCount >= 6) this.drawSafariBoots(g);
    }

    if (this.mood === "won") {
      const cg = this.confettiGraphics;
      const sparkles = [
        { x: -64, y: -78, color: STRAWBERRY_PINK, r: 5 },
        { x: 64, y: -74, color: LAGOON_TEAL, r: 5 },
        { x: -68, y: -18, color: LAGOON_TEAL, r: 4 },
        { x: 68, y: -14, color: STRAWBERRY_PINK, r: 5 },
      ];
      for (const s of sparkles) {
        cg.fillStyle(s.color, 1);
        cg.fillCircle(s.x, s.y, s.r);
      }
    }
  }

  private clearTween(): void {
    if (this.activeTween) {
      this.activeTween.stop();
      this.activeTween = undefined;
    }
    if (this.characterContainer) {
      this.characterContainer.setPosition(0, 14);
      this.characterContainer.setAngle(0);
    }
    this.clearGuidedAnimal();
  }

  setWrongGuesses(count: number): void {
    const clamped = Math.max(0, Math.min(6, count));
    const grew = clamped > this.currentCount;
    this.currentCount = clamped;
    this.mood = "neutral";
    this.clearTween();
    this.redrawCharacter();

    if (grew && this.scene && this.characterContainer && !prefersReducedMotion()) {
      this.activeTween = this.scene.tweens.add({
        targets: this.characterContainer,
        y: { from: 8, to: 14 },
        duration: 180,
        ease: "Bounce.easeOut",
      });
    }
  }

  playWin(): void {
    this.mood = "won";
    this.clearTween();
    this.redrawCharacter();
    this.showSpeechBubble("Woohoo! Awesome spelling!");
    if (this.scene && this.characterContainer && !prefersReducedMotion()) {
      this.activeTween = this.scene.tweens.add({
        targets: this.characterContainer,
        y: 4,
        duration: 240,
        yoyo: true,
        repeat: 2,
        ease: "Sine.easeOut",
      });
    }
  }

  playLoss(avatarId: AnimalAvatarId = "panda"): void {
    this.currentCount = 6;
    this.mood = "lost";
    this.clearTween();
    this.redrawCharacter();
    this.showSpeechBubble("Time to head back to your habitat!");

    if (this.scene && this.rootContainer) {
      // Completed Zookeeper waves & gently guides the mischievous animal home!
      const animal = renderPhaserAvatar(this.scene, 86, 86, avatarId, 20);
      this.rootContainer.add(animal);
      this.guidedAnimalNode = animal;

      if (!prefersReducedMotion()) {
        this.animalTween = this.scene.tweens.add({
          targets: animal,
          x: 56,
          y: { from: 86, to: 76 },
          duration: 380,
          yoyo: true,
          repeat: 1,
          ease: "Sine.easeInOut",
          onComplete: () => {
            animal.setPosition(56, 86);
          },
        });
      } else {
        animal.setPosition(56, 86);
      }
    }

    if (this.scene && this.characterContainer && !prefersReducedMotion()) {
      this.activeTween = this.scene.tweens.add({
        targets: this.characterContainer,
        angle: { from: -4, to: 4 },
        duration: 160,
        yoyo: true,
        repeat: 2,
        onComplete: () => {
          this.characterContainer?.setAngle(0);
        },
      });
    }
  }

  reset(): void {
    this.currentCount = 0;
    this.mood = "neutral";
    this.hideSpeechBubble();
    this.clearTween();
    this.redrawCharacter();
  }

  destroy(): void {
    this.clearTween();
    this.rootContainer?.destroy(true);
  }
}
