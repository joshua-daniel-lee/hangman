import * as Phaser from "phaser";
import { getAnimalAvatarMeta, type AnimalAvatarId } from "@/shared/avatars";
import { gameAudio } from "../audio/GameAudioManager";

export const PHASER_UI_FONT =
  '"Euclid Circular A", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

const DEEP_TEAL_INK = 0x003b44;
const STRAWBERRY_PINK = 0xff4d8d;

function hexToNumber(hex: string): number {
  return Number.parseInt(hex.replace("#", ""), 16);
}

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
  );
}

export function renderPhaserAvatar(
  scene: Phaser.Scene,
  x: number,
  y: number,
  avatarId: AnimalAvatarId,
  radius: number
): Phaser.GameObjects.Container {
  const meta = getAnimalAvatarMeta(avatarId);
  const container = scene.add.container(x, y);

  const ringG = scene.add.graphics();
  ringG.fillStyle(hexToNumber(meta.bgHex), 1);
  ringG.lineStyle(Math.max(2, radius * 0.08), hexToNumber(meta.ringHex), 1);
  ringG.fillCircle(0, 0, radius);
  ringG.strokeCircle(0, 0, radius);
  container.add(ringG);

  const textureKey = `avatar-${avatarId}`;
  if (scene.textures.exists(textureKey)) {
    const img = scene.add
      .image(0, 0, textureKey)
      .setDisplaySize(radius * 1.65, radius * 1.65);
    container.add(img);
    return container;
  }

  const g = scene.add.graphics();
  const s = radius / 28; // normalized scale unit around a 28px reference radius
  const strokeW = Math.max(1.5, 2 * s);

  // 1. Ear / Mane / Fin silhouette behind head using meta.earStyle & meta.secondaryColor
  switch (meta.earStyle) {
    case "round": {
      // Panda dark round ears
      g.fillStyle(meta.secondaryColor, 1);
      g.fillCircle(-13 * s, -13 * s, 7 * s);
      g.fillCircle(13 * s, -13 * s, 7 * s);
      break;
    }
    case "pointed": {
      // Fox pointed ears + cream inner triangles
      g.fillStyle(meta.primaryColor, 1);
      g.lineStyle(strokeW, DEEP_TEAL_INK, 1);
      g.fillTriangle(-17 * s, -6 * s, -14 * s, -22 * s, -4 * s, -12 * s);
      g.strokeTriangle(-17 * s, -6 * s, -14 * s, -22 * s, -4 * s, -12 * s);
      g.fillTriangle(17 * s, -6 * s, 14 * s, -22 * s, 4 * s, -12 * s);
      g.strokeTriangle(17 * s, -6 * s, 14 * s, -22 * s, 4 * s, -12 * s);
      g.fillStyle(meta.secondaryColor, 1);
      g.fillTriangle(-14 * s, -9 * s, -13 * s, -18 * s, -7 * s, -12 * s);
      g.fillTriangle(14 * s, -9 * s, 13 * s, -18 * s, 7 * s, -12 * s);
      break;
    }
    case "flipper": {
      // Penguin side flippers
      g.fillStyle(meta.primaryColor, 1);
      g.fillEllipse(-17 * s, 4 * s, 8 * s, 16 * s);
      g.fillEllipse(17 * s, 4 * s, 8 * s, 16 * s);
      break;
    }
    case "mane": {
      // Lion fluffy golden mane puffs around head
      g.fillStyle(meta.secondaryColor, 1);
      g.lineStyle(strokeW, DEEP_TEAL_INK, 1);
      for (let a = 0; a < 8; a++) {
        const rad = (a * Math.PI) / 4;
        g.fillCircle(Math.cos(rad) * 14 * s, Math.sin(rad) * 14 * s + 1 * s, 7.5 * s);
      }
      g.fillCircle(0, 1 * s, 19 * s);
      g.strokeCircle(0, 1 * s, 19.5 * s);
      break;
    }
    case "fluffy": {
      // Koala big round side ears + white inner fluff
      g.fillStyle(meta.primaryColor, 1);
      g.lineStyle(strokeW, DEEP_TEAL_INK, 1);
      g.fillCircle(-16 * s, -4 * s, 8.5 * s);
      g.strokeCircle(-16 * s, -4 * s, 8.5 * s);
      g.fillCircle(16 * s, -4 * s, 8.5 * s);
      g.strokeCircle(16 * s, -4 * s, 8.5 * s);
      g.fillStyle(meta.secondaryColor, 1);
      g.fillCircle(-16 * s, -4 * s, 4.5 * s);
      g.fillCircle(16 * s, -4 * s, 4.5 * s);
      break;
    }
    case "fin": {
      // Dolphin top dorsal fin + splash heart
      g.fillStyle(meta.primaryColor, 1);
      g.lineStyle(strokeW, DEEP_TEAL_INK, 1);
      g.fillTriangle(-4 * s, -13 * s, 2 * s, -23 * s, 8 * s, -12 * s);
      g.strokeTriangle(-4 * s, -13 * s, 2 * s, -23 * s, 8 * s, -12 * s);
      g.fillStyle(STRAWBERRY_PINK, 1);
      g.fillCircle(15 * s, -15 * s, 3.2 * s);
      break;
    }
    case "tall": {
      // Bunny tall upright ears + pink lining
      g.fillStyle(meta.primaryColor, 1);
      g.lineStyle(strokeW, DEEP_TEAL_INK, 1);
      g.fillEllipse(-8 * s, -15 * s, 7.5 * s, 17 * s);
      g.strokeEllipse(-8 * s, -15 * s, 7.5 * s, 17 * s);
      g.fillEllipse(8 * s, -15 * s, 7.5 * s, 17 * s);
      g.strokeEllipse(8 * s, -15 * s, 7.5 * s, 17 * s);
      g.fillStyle(STRAWBERRY_PINK, 1);
      g.fillEllipse(-8 * s, -15 * s, 3.5 * s, 11 * s);
      g.fillEllipse(8 * s, -15 * s, 3.5 * s, 11 * s);
      break;
    }
    case "eyes": {
      // Frog raised top eye bumps
      g.fillStyle(meta.primaryColor, 1);
      g.lineStyle(strokeW, DEEP_TEAL_INK, 1);
      g.fillCircle(-9 * s, -13 * s, 6.5 * s);
      g.strokeCircle(-9 * s, -13 * s, 6.5 * s);
      g.fillCircle(9 * s, -13 * s, 6.5 * s);
      g.strokeCircle(9 * s, -13 * s, 6.5 * s);
      break;
    }
  }

  // 2. Main head circle
  g.fillStyle(meta.primaryColor, 1);
  g.lineStyle(strokeW, DEEP_TEAL_INK, 1);
  g.fillCircle(0, 2 * s, 15 * s);
  g.strokeCircle(0, 2 * s, 15 * s);

  // 3. Facial markings
  if (meta.earStyle === "round") {
    // Panda eye patches
    g.fillStyle(meta.secondaryColor, 1);
    g.fillEllipse(-6 * s, 0, 6.5 * s, 5 * s);
    g.fillEllipse(6 * s, 0, 6.5 * s, 5 * s);
  } else if (meta.earStyle === "flipper" || meta.earStyle === "fin") {
    // Penguin / Dolphin light face belly patch
    g.fillStyle(meta.secondaryColor, 1);
    g.fillEllipse(0, 5 * s, 21 * s, 16 * s);
  } else if (meta.earStyle === "pointed") {
    // Fox cream cheek puffs
    g.fillStyle(meta.secondaryColor, 1);
    g.fillEllipse(0, 7 * s, 22 * s, 12 * s);
  }

  // 4. Eyes
  const eyeY = meta.earStyle === "eyes" ? -13 * s : 0;
  const eyeX = meta.earStyle === "eyes" ? 9 * s : 6 * s;
  g.fillStyle(meta.earStyle === "round" ? 0xffffff : DEEP_TEAL_INK, 1);
  g.fillCircle(-eyeX, eyeY, 2.3 * s);
  g.fillCircle(eyeX, eyeY, 2.3 * s);

  // 5. Rosy Strawberry Pink cheeks
  g.fillStyle(STRAWBERRY_PINK, 0.42);
  g.fillCircle(-9.5 * s, 5 * s, 3.2 * s);
  g.fillCircle(9.5 * s, 5 * s, 3.2 * s);

  // 6. Nose / Beak + Cheerful Smile
  if (meta.earStyle === "flipper") {
    g.fillStyle(0xff9f1c, 1);
    g.fillTriangle(-3.5 * s, 3 * s, 3.5 * s, 3 * s, 0, 8 * s);
  } else if (meta.earStyle === "fluffy") {
    g.fillStyle(DEEP_TEAL_INK, 1);
    g.fillEllipse(0, 3 * s, 5 * s, 6.5 * s);
  } else {
    g.fillStyle(DEEP_TEAL_INK, 1);
    g.fillCircle(0, 3.5 * s, 2 * s);
    g.lineStyle(Math.max(1.4, 1.8 * s), DEEP_TEAL_INK, 1);
    g.beginPath();
    g.arc(
      0,
      4.5 * s,
      5.5 * s,
      Phaser.Math.DegToRad(20),
      Phaser.Math.DegToRad(160),
      false
    );
    g.strokePath();
  }

  container.add(g);
  return container;
}

export function addSunlitSkyAndClouds(
  scene: Phaser.Scene,
  width = 840,
  height = 525
): void {
  const sky = scene.add.graphics();
  sky.fillGradientStyle(0xe8f9fb, 0xe8f9fb, 0xffffff, 0xfff7fa, 1);
  sky.fillRect(0, 0, width, height);

  // Sunny meadow hills along bottom
  sky.fillStyle(0xd9f7fa, 0.75);
  sky.fillEllipse(180, height + 10, 460, 110);
  sky.fillStyle(0xfff0f6, 0.8);
  sky.fillEllipse(660, height + 14, 480, 120);

  const cloudPositions = [
    { x: 120, y: 58, scale: 0.95, drift: 26, dur: 4400 },
    { x: 430, y: 42, scale: 0.75, drift: -22, dur: 5100 },
    { x: 725, y: 66, scale: 0.9, drift: -28, dur: 4700 },
  ];

  for (const spec of cloudPositions) {
    const cloud = scene.add.container(spec.x, spec.y);
    const cg = scene.add.graphics();
    cg.fillStyle(0xffffff, 0.95);
    cg.lineStyle(2, 0xcbe8ec, 1);
    cg.fillRoundedRect(-44, -12, 88, 28, 14);
    cg.fillCircle(-18, -12, 16);
    cg.fillCircle(12, -15, 19);
    cg.strokeRoundedRect(-44, -12, 88, 28, 14);
    cloud.add(cg);
    cloud.setScale(spec.scale);

    if (!prefersReducedMotion()) {
      scene.tweens.add({
        targets: cloud,
        x: spec.x + spec.drift,
        duration: spec.dur,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }
  }
}

export function buildPhaserPillButton(
  scene: Phaser.Scene,
  options: {
    x: number;
    y: number;
    width: number;
    height: number;
    label: string;
    variant: "pink" | "teal" | "outline";
    fontSize?: string;
    onClick: () => void;
  }
): {
  container: Phaser.GameObjects.Container;
  labelText: Phaser.GameObjects.Text;
} {
  const { x, y, width, height, label, variant, onClick } = options;
  const container = scene.add.container(x, y);
  const bg = scene.add.graphics();

  const textColor = variant === "outline" ? "#003b44" : "#ffffff";
  const labelText = scene.add
    .text(0, 0, label, {
      fontFamily: PHASER_UI_FONT,
      fontSize: options.fontSize ?? "16px",
      fontStyle: "700",
      color: textColor,
    })
    .setOrigin(0.5, 0.5);

  const paint = (pressed: boolean) => {
    bg.clear();
    const r = height / 2;
    if (variant === "pink") {
      if (!pressed) {
        bg.fillStyle(0xd82b6c, 1);
        bg.fillRoundedRect(-width / 2, -height / 2 + 3, width, height, r);
      }
      bg.fillStyle(pressed ? 0xd82b6c : 0xff4d8d, 1);
      bg.fillRoundedRect(
        -width / 2,
        -height / 2 + (pressed ? 2 : 0),
        width,
        height,
        r
      );
    } else if (variant === "teal") {
      if (!pressed) {
        bg.fillStyle(0x006b76, 1);
        bg.fillRoundedRect(-width / 2, -height / 2 + 3, width, height, r);
      }
      bg.fillStyle(pressed ? 0x006b76 : 0x008b99, 1);
      bg.fillRoundedRect(
        -width / 2,
        -height / 2 + (pressed ? 2 : 0),
        width,
        height,
        r
      );
    } else {
      bg.fillStyle(pressed ? 0xd9f7fa : 0xffffff, 1);
      bg.lineStyle(2, 0x67b7c1, 1);
      bg.fillRoundedRect(-width / 2, -height / 2, width, height, r);
      bg.strokeRoundedRect(-width / 2, -height / 2, width, height, r);
    }
  };
  paint(false);

  container.add([bg, labelText]);
  container.setSize(width, height);
  container.setInteractive({ useHandCursor: true });
  container.on("pointerdown", () => paint(true));
  container.on("pointerout", () => paint(false));
  container.on("pointerup", () => {
    paint(false);
    gameAudio.playButtonPop();
    onClick();
  });

  return { container, labelText };
}
