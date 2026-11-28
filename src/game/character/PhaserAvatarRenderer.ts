import * as Phaser from "phaser";
import { getAnimalAvatarMeta, type AnimalAvatarId } from "@/shared/avatars";
import { gameAudio } from "../audio/GameAudioManager";

export const PHASER_UI_FONT =
  '"Euclid Circular A", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

export const STAGE_WIDTH = 1280;
export const STAGE_HEIGHT = 720;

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

  // Crisp circular white & pastel medallion backing
  const ringG = scene.add.graphics();
  ringG.fillStyle(0xffffff, 1);
  ringG.fillCircle(0, 0, radius);
  ringG.fillStyle(hexToNumber(meta.bgHex), 0.55);
  ringG.fillCircle(0, 0, radius * 0.92);
  ringG.lineStyle(Math.max(2.5, radius * 0.08), hexToNumber(meta.ringHex), 1);
  ringG.strokeCircle(0, 0, radius);
  container.add(ringG);

  const cutoutKey = `avatar-${avatarId}`;
  const rawKey = `avatar-raw-${avatarId}`;
  const texKey = scene.textures.exists(cutoutKey)
    ? cutoutKey
    : scene.textures.exists(rawKey)
      ? rawKey
      : null;

  if (texKey) {
    const img = scene.add
      .image(0, 0, texKey)
      .setDisplaySize(radius * 1.82, radius * 1.82);
    container.add(img);
    return container;
  }

  // Built-in storybook Winter Owl fallback if /art/Owl.jpeg is ever absent
  if (avatarId === "owl") {
    const owlG = scene.add.graphics();
    const s = radius / 28;
    owlG.fillStyle(0xf3d5a5, 1);
    owlG.lineStyle(2 * s, 0x003b44, 1);
    owlG.fillCircle(0, 2 * s, 16 * s);
    owlG.strokeCircle(0, 2 * s, 16 * s);
    owlG.fillStyle(0x008b99, 1);
    owlG.fillTriangle(-14 * s, -8 * s, -18 * s, -20 * s, -5 * s, -12 * s);
    owlG.fillTriangle(14 * s, -8 * s, 18 * s, -20 * s, 5 * s, -12 * s);
    owlG.fillStyle(0xffffff, 1);
    owlG.fillCircle(-6 * s, 0, 5.5 * s);
    owlG.fillCircle(6 * s, 0, 5.5 * s);
    owlG.fillStyle(0x003b44, 1);
    owlG.fillCircle(-6 * s, 0, 3 * s);
    owlG.fillCircle(6 * s, 0, 3 * s);
    owlG.fillStyle(0xffb703, 1);
    owlG.fillTriangle(-3 * s, 4 * s, 3 * s, 4 * s, 0, 9 * s);
    container.add(owlG);
    return container;
  }

  // Minimal fallback initial badge if texture not yet ready
  const fallback = scene.add
    .text(0, 0, meta.label.slice(0, 2).toUpperCase(), {
      fontFamily: PHASER_UI_FONT,
      fontSize: `${Math.round(radius * 0.72)}px`,
      fontStyle: "700",
      color: "#003b44",
    })
    .setOrigin(0.5, 0.5);
  container.add(fallback);
  return container;
}

export function addWinterZooBackdrop(
  scene: Phaser.Scene,
  width = STAGE_WIDTH,
  height = STAGE_HEIGHT,
  overlayAlpha = 0.16
): void {
  if (scene.textures.exists("winter-bg")) {
    const bg = scene.add.image(width / 2, height / 2, "winter-bg");
    const scaleX = width / bg.width;
    const scaleY = height / bg.height;
    bg.setScale(Math.max(scaleX, scaleY));
  } else {
    const sky = scene.add.graphics();
    sky.fillGradientStyle(0xc8f4f9, 0xc8f4f9, 0xf2fbfb, 0xffffff, 1);
    sky.fillRect(0, 0, width, height);
  }

  if (overlayAlpha > 0) {
    const veil = scene.add.graphics();
    veil.fillStyle(0xf2fbfb, overlayAlpha);
    veil.fillRect(0, 0, width, height);
  }

  // Gentle drifting winter snowflakes across the Winter Zoo sky!
  if (!scene.textures.exists("winter-snowflake")) {
    const sg = scene.make.graphics({ x: 0, y: 0 });
    sg.fillStyle(0xffffff, 0.95);
    sg.lineStyle(1.5, 0x008b99, 0.35);
    sg.fillCircle(6, 6, 5);
    sg.strokeCircle(6, 6, 5);
    sg.generateTexture("winter-snowflake", 12, 12);
    sg.destroy();
  }

  if (!prefersReducedMotion()) {
    scene.add.particles(0, -10, "winter-snowflake", {
      x: { min: 20, max: width - 20 },
      y: -10,
      lifespan: 6800,
      speedY: { min: 32, max: 68 },
      speedX: { min: -18, max: 18 },
      scale: { min: 0.45, max: 0.95 },
      alpha: { start: 0.88, end: 0.2 },
      frequency: 360,
      quantity: 1,
    });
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
      fontSize: options.fontSize ?? "20px",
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
        bg.fillRoundedRect(-width / 2, -height / 2 + 4, width, height, r);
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
        bg.fillRoundedRect(-width / 2, -height / 2 + 4, width, height, r);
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
      bg.fillStyle(pressed ? 0xd9f7fa : 0xffffff, 0.96);
      bg.lineStyle(2.5, 0x67b7c1, 1);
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
