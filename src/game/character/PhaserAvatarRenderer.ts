import * as Phaser from "phaser";
import { getAnimalAvatarMeta, type AnimalAvatarId } from "@/shared/avatars";
import { getBadgeMeta, type BadgeId } from "@/shared/badges";
import type { DifficultyTier } from "@/types/domain";
import { gameAudio } from "../audio/GameAudioManager";

export const PHASER_UI_FONT =
  '"Euclid Circular A", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

export const PHASER_HAND_FONT =
  '"Caveat", "Bradley Hand", "Segoe Print", "Comic Sans MS", cursive';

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

export function renderPhaserBadge(
  scene: Phaser.Scene,
  x: number,
  y: number,
  badgeId: BadgeId,
  size: number
): Phaser.GameObjects.Container {
  const meta = getBadgeMeta(badgeId);
  const container = scene.add.container(x, y);
  const texKey = `badge-${badgeId}`;

  if (scene.textures.exists(texKey)) {
    const img = scene.add.image(0, 0, texKey).setDisplaySize(size, size);
    container.add(img);
    return container;
  }

  const card = scene.add.graphics();
  card.fillStyle(0xffffff, 1);
  card.lineStyle(2.5, hexToNumber(meta.accentHex), 1);
  card.fillRoundedRect(-size / 2, -size / 2, size, size, size * 0.24);
  card.strokeRoundedRect(-size / 2, -size / 2, size, size, size * 0.24);
  const sym = scene.add
    .text(0, 0, meta.fallbackSymbol, {
      fontFamily: PHASER_UI_FONT,
      fontSize: `${Math.round(size * 0.45)}px`,
      fontStyle: "700",
      color: "#003b44",
    })
    .setOrigin(0.5, 0.5);
  container.add([card, sym]);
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

export function buildPhaserDifficultyPills(
  scene: Phaser.Scene,
  options: {
    parent: Phaser.GameObjects.Container;
    items: ReadonlyArray<{ tier: DifficultyTier; label: string; x: number }>;
    pillWidth: number;
    pillHeight: number;
    initialTier: DifficultyTier;
    onSelect: (tier: DifficultyTier) => void;
  }
): { setActiveTier: (tier: DifficultyTier) => void } {
  const bgs = new Map<DifficultyTier, Phaser.GameObjects.Graphics>();
  let activeTier = options.initialTier;
  const hw = options.pillWidth / 2;
  const hh = options.pillHeight / 2;

  const repaint = () => {
    for (const [tier, bg] of bgs.entries()) {
      const active = tier === activeTier;
      bg.clear();
      bg.fillStyle(active ? 0xd9f7fa : 0xffffff, 1);
      bg.lineStyle(2.5, active ? 0x008b99 : 0x67b7c1, 1);
      bg.fillRoundedRect(-hw, -hh, options.pillWidth, options.pillHeight, hh);
      bg.strokeRoundedRect(-hw, -hh, options.pillWidth, options.pillHeight, hh);
    }
  };

  for (const item of options.items) {
    const pill = scene.add.container(item.x, 0);
    const bg = scene.add.graphics();
    const txt = scene.add
      .text(0, 0, item.label, {
        fontFamily: PHASER_UI_FONT,
        fontSize: "16px",
        fontStyle: "700",
        color: "#003b44",
      })
      .setOrigin(0.5, 0.5);
    pill.add([bg, txt]);
    pill.setSize(options.pillWidth, options.pillHeight);
    pill.setInteractive({ useHandCursor: true });
    pill.on("pointerup", () => {
      gameAudio.playButtonPop();
      activeTier = item.tier;
      repaint();
      options.onSelect(item.tier);
    });
    bgs.set(item.tier, bg);
    options.parent.add(pill);
  }

  repaint();
  return {
    setActiveTier: (tier: DifficultyTier) => {
      activeTier = tier;
      repaint();
    },
  };
}
