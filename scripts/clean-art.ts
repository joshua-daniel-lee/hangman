import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { CHRISTMAS_BADGE_IDS, GREEK_GOD_BADGE_IDS } from "../src/shared/badges";

const ROOT_DIR = process.cwd();
const ART_DIR = path.join(ROOT_DIR, "public/art");
const STAGE_DIR = path.join(ART_DIR, "stage");
const AVATARS_DIR = path.join(ART_DIR, "avatars");
const BADGES_DIR = path.join(ART_DIR, "badges");

const SNOWMAN_TARGET_WIDTH = 540;
const SNOWMAN_TARGET_HEIGHT = 805;
const AVATAR_TARGET_SIZE = 320;
const BADGE_TARGET_SIZE = 320;
const BADGE_INNER_SIZE = 308;

const AVATAR_SOURCES: ReadonlyArray<{ rawName: string; slug: string }> = [
  { rawName: "Panda.jpeg", slug: "panda" },
  { rawName: "Penguin.jpeg", slug: "penguin" },
  { rawName: "Tiger.jpeg", slug: "tiger" },
  { rawName: "Otter.jpeg", slug: "otter" },
  { rawName: "Capybara.jpeg", slug: "capybara" },
  { rawName: "Sloth.jpeg", slug: "sloth" },
  { rawName: "Giraffe.jpeg", slug: "giraffe" },
  { rawName: "Elephant.jpeg", slug: "elephant" },
  { rawName: "Owl.jpeg", slug: "owl" },
];

function isExteriorWhitePixel(r: number, g: number, b: number, a: number): boolean {
  if (a === 0) return true;
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  return r >= 233 && g >= 233 && b >= 233 && maxC - minC <= 22;
}

function floodFillExteriorWhiteToTransparent(
  rgba: Buffer,
  width: number,
  height: number
): Buffer {
  const out = Buffer.from(rgba);
  const total = width * height;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const trySeed = (idx: number) => {
    if (visited[idx]) return;
    const p = idx * 4;
    if (isExteriorWhitePixel(out[p], out[p + 1], out[p + 2], out[p + 3])) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < width; x++) {
    trySeed(x);
    trySeed((height - 1) * width + x);
  }
  for (let y = 0; y < height; y++) {
    trySeed(y * width);
    trySeed(y * width + (width - 1));
  }

  while (head < tail) {
    const curr = queue[head++];
    out[curr * 4 + 3] = 0;

    const cx = curr % width;
    const cy = (curr - cx) / width;

    if (cx > 0) trySeed(curr - 1);
    if (cx < width - 1) trySeed(curr + 1);
    if (cy > 0) trySeed(curr - width);
    if (cy < height - 1) trySeed(curr + width);
  }

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      if (visited[idx]) continue;

      const touchesExterior =
        visited[idx - 1] ||
        visited[idx + 1] ||
        visited[idx - width] ||
        visited[idx + width];

      if (touchesExterior) {
        const p = idx * 4;
        const lum = (out[p] + out[p + 1] + out[p + 2]) / 3;
        if (lum > 208) {
          out[p + 3] = Math.max(
            0,
            Math.min(255, Math.round(((255 - lum) / 47) * 255))
          );
        }
      }
    }
  }

  return out;
}

function findOpaqueBounds(
  rgba: Buffer,
  width: number,
  height: number
): { left: number; top: number; width: number; height: number } | null {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const alpha = rgba[(y * width + x) * 4 + 3];
      if (alpha > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return null;
  return {
    left: minX,
    top: minY,
    width: maxX - minX + 1,
    height: maxY - minY + 1,
  };
}

async function writeRgbaSquareCutoutToWebp(params: {
  rgba: Buffer;
  width: number;
  height: number;
  destPath: string;
  targetSize: number;
  trimAndPadInnerSize?: number;
  quality?: number;
}): Promise<void> {
  const cutout = floodFillExteriorWhiteToTransparent(
    params.rgba,
    params.width,
    params.height
  );

  let pipeline = sharp(cutout, {
    raw: { width: params.width, height: params.height, channels: 4 },
  });

  if (params.trimAndPadInnerSize) {
    const bounds = findOpaqueBounds(cutout, params.width, params.height);
    if (bounds) {
      pipeline = pipeline.extract(bounds);
    }
    const inner = params.trimAndPadInnerSize;
    const pad = Math.floor((params.targetSize - inner) / 2);
    pipeline = pipeline
      .resize(inner, inner, {
        fit: "contain",
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .extend({
        top: pad,
        bottom: params.targetSize - inner - pad,
        left: pad,
        right: params.targetSize - inner - pad,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      });
  } else {
    pipeline = pipeline.resize(params.targetSize, params.targetSize, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    });
  }

  await pipeline
    .webp({ quality: params.quality ?? 90, alphaQuality: 100, effort: 5 })
    .toFile(params.destPath);
}

async function fileExists(targetPath: string): Promise<boolean> {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

async function removeDsStoreFiles(dir: string): Promise<number> {
  let removed = 0;
  const entries = await fs.readdir(dir, { withFileTypes: true }).catch(() => []);
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.name === ".DS_Store") {
      await fs.unlink(full).catch(() => undefined);
      removed += 1;
    } else if (entry.isDirectory()) {
      removed += await removeDsStoreFiles(full);
    }
  }
  return removed;
}

async function processBackground(): Promise<void> {
  const rawBg = path.join(ART_DIR, "Background.jpeg");
  if (!(await fileExists(rawBg))) return;

  const dest = path.join(STAGE_DIR, "background.webp");
  await sharp(rawBg)
    .resize({ width: 1920, withoutEnlargement: true })
    .webp({ quality: 84, effort: 5 })
    .toFile(dest);
  await fs.unlink(rawBg);
  console.log("  ✓ stage/background.webp");
}

async function processSnowman(): Promise<void> {
  const rawSnowman = path.join(ART_DIR, "Snowman.jpeg");
  if (!(await fileExists(rawSnowman))) return;

  const { data, info } = await sharp(rawSnowman)
    .resize(SNOWMAN_TARGET_WIDTH, SNOWMAN_TARGET_HEIGHT, { fit: "fill" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const cutout = floodFillExteriorWhiteToTransparent(
    data,
    info.width,
    info.height
  );

  const dest = path.join(STAGE_DIR, "snowman.webp");
  await sharp(cutout, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .webp({ lossless: true, effort: 5 })
    .toFile(dest);
  await fs.unlink(rawSnowman);
  console.log("  ✓ stage/snowman.webp (lossless alpha cutout)");
}

async function processAvatars(): Promise<void> {
  for (const { rawName, slug } of AVATAR_SOURCES) {
    const rawPath = path.join(ART_DIR, rawName);
    if (!(await fileExists(rawPath))) continue;

    const { data, info } = await sharp(rawPath)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    await writeRgbaSquareCutoutToWebp({
      rgba: data,
      width: info.width,
      height: info.height,
      destPath: path.join(AVATARS_DIR, `${slug}.webp`),
      targetSize: AVATAR_TARGET_SIZE,
    });
    await fs.unlink(rawPath);
    console.log(`  ✓ avatars/${slug}.webp`);
  }
}

async function sliceFourByThreeBadgeSheet(
  sheetPath: string,
  slugs: readonly string[]
): Promise<void> {
  if (!(await fileExists(sheetPath))) return;

  const meta = await sharp(sheetPath).metadata();
  const sheetW = meta.width ?? 2400;
  const sheetH = meta.height ?? 1792;
  const cols = 4;
  const rows = 3;

  for (let idx = 0; idx < slugs.length; idx++) {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x0 = Math.round((col * sheetW) / cols);
    const x1 = Math.round(((col + 1) * sheetW) / cols);
    const y0 = Math.round((row * sheetH) / rows);
    const y1 = Math.round(((row + 1) * sheetH) / rows);

    const { data, info } = await sharp(sheetPath)
      .extract({ left: x0, top: y0, width: x1 - x0, height: y1 - y0 })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    await writeRgbaSquareCutoutToWebp({
      rgba: data,
      width: info.width,
      height: info.height,
      destPath: path.join(BADGES_DIR, `${slugs[idx]}.webp`),
      targetSize: BADGE_TARGET_SIZE,
      trimAndPadInnerSize: BADGE_INNER_SIZE,
      quality: 92,
    });

    console.log(`  ✓ badges/${slugs[idx]}.webp`);
  }

  await fs.unlink(sheetPath);
}

async function processLooseBadgeDrops(): Promise<void> {
  const entries = await fs.readdir(BADGES_DIR, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const ext = path.extname(entry.name).toLowerCase();
    if (ext !== ".jpeg" && ext !== ".jpg" && ext !== ".png") continue;

    const slug = path.basename(entry.name, path.extname(entry.name)).toLowerCase();
    const srcPath = path.join(BADGES_DIR, entry.name);
    const { data, info } = await sharp(srcPath)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    await writeRgbaSquareCutoutToWebp({
      rgba: data,
      width: info.width,
      height: info.height,
      destPath: path.join(BADGES_DIR, `${slug}.webp`),
      targetSize: BADGE_TARGET_SIZE,
      trimAndPadInnerSize: BADGE_INNER_SIZE,
      quality: 92,
    });
    await fs.unlink(srcPath);
    console.log(`  ✓ badges/${slug}.webp (from loose drop ${entry.name})`);
  }
}

async function main(): Promise<void> {
  console.log("🎨 Cleaning and optimizing public/art/ assets...");
  await Promise.all([
    fs.mkdir(STAGE_DIR, { recursive: true }),
    fs.mkdir(AVATARS_DIR, { recursive: true }),
    fs.mkdir(BADGES_DIR, { recursive: true }),
  ]);

  const removedDs =
    (await removeDsStoreFiles(ART_DIR)) +
    (await removeDsStoreFiles(path.join(ROOT_DIR, "public")));
  const rootDs = path.join(ROOT_DIR, ".DS_Store");
  if (await fileExists(rootDs)) {
    await fs.unlink(rootDs).catch(() => undefined);
  }
  if (removedDs > 0) {
    console.log(`  ✓ Removed ${removedDs} .DS_Store file(s)`);
  }

  await processBackground();
  await processSnowman();
  await processAvatars();
  await sliceFourByThreeBadgeSheet(
    path.join(ART_DIR, "12daysbadges.jpeg"),
    CHRISTMAS_BADGE_IDS
  );
  await sliceFourByThreeBadgeSheet(
    path.join(ART_DIR, "greekbadges.jpeg"),
    GREEK_GOD_BADGE_IDS
  );
  await processLooseBadgeDrops();

  const [stageFiles, avatarFiles, badgeFiles] = await Promise.all([
    fs.readdir(STAGE_DIR),
    fs.readdir(AVATARS_DIR),
    fs.readdir(BADGES_DIR),
  ]);
  console.log(
    `✨ Art cleanup complete: ${stageFiles.length} stage, ${avatarFiles.length} avatars, ${badgeFiles.length} badges ready.`
  );
}

main().catch((err) => {
  console.error("Art cleanup failed:", err);
  process.exit(1);
});
