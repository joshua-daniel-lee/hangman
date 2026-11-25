/**
 * Runtime HTML5 Canvas processor for `/public/art/*.jpeg` illustrations.
 *
 * 1. Downscales high-res JPEG source artwork cleanly to crisp Retina display dimensions.
 * 2. Runs a 4-corner exterior BFS flood-fill through the pure white JPEG backdrop,
 *    stopping at the closed dark-teal ink outline so interior white snow/fur/bellies
 *    remain 100% opaque while the exterior box becomes crystal-clear transparent.
 * 3. Slices the transparent Snowman into 6 exact non-overlapping anatomical parts
 *    (1: Bottom Snowball, 2: Middle Snowball & Scarf, 3: Smiling Head,
 *     4: Winter Beanie Hat, 5: Left Mitten Arm, 6: Right Mitten Arm)
 *    so parts 1..6 assemble with zero seams or overlap.
 */

export const SNOWMAN_CANVAS_WIDTH = 540;
export const SNOWMAN_CANVAS_HEIGHT = 805;
export const AVATAR_CANVAS_SIZE = 320;

function isExteriorWhitePixel(r: number, g: number, b: number): boolean {
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  return r >= 235 && g >= 235 && b >= 235 && maxC - minC <= 20;
}

export function createTransparentCutoutCanvas(
  source: CanvasImageSource,
  targetWidth: number,
  targetHeight: number
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return canvas;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, targetWidth, targetHeight);

  const imgData = ctx.getImageData(0, 0, targetWidth, targetHeight);
  const data = imgData.data;
  const total = targetWidth * targetHeight;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const trySeed = (idx: number) => {
    if (visited[idx]) return;
    const p = idx * 4;
    if (isExteriorWhitePixel(data[p], data[p + 1], data[p + 2])) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  // Seed all 4 border edges of the frame
  for (let x = 0; x < targetWidth; x++) {
    trySeed(x);
    trySeed((targetHeight - 1) * targetWidth + x);
  }
  for (let y = 0; y < targetHeight; y++) {
    trySeed(y * targetWidth);
    trySeed(y * targetWidth + (targetWidth - 1));
  }

  while (head < tail) {
    const curr = queue[head++];
    const p = curr * 4;
    data[p + 3] = 0; // Make exterior white pixel transparent

    const cx = curr % targetWidth;
    const cy = (curr - cx) / targetWidth;

    if (cx > 0) trySeed(curr - 1);
    if (cx < targetWidth - 1) trySeed(curr + 1);
    if (cy > 0) trySeed(curr - targetWidth);
    if (cy < targetHeight - 1) trySeed(curr + targetWidth);
  }

  // Anti-alias 1px outer JPEG halo right along the exterior boundary
  for (let y = 1; y < targetHeight - 1; y++) {
    for (let x = 1; x < targetWidth - 1; x++) {
      const idx = y * targetWidth + x;
      if (visited[idx]) continue;

      const touchesExterior =
        visited[idx - 1] ||
        visited[idx + 1] ||
        visited[idx - targetWidth] ||
        visited[idx + targetWidth];

      if (touchesExterior) {
        const p = idx * 4;
        const lum = (data[p] + data[p + 1] + data[p + 2]) / 3;
        if (lum > 210) {
          data[p + 3] = Math.max(
            0,
            Math.min(255, Math.round(((255 - lum) / 45) * 255))
          );
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

/**
 * Classifies normalized `(nx, ny)` in `[0..1]` on `Snowman.jpeg` (`1696 × 2528`)
 * into one of the 6 ground-up Snowman parts (`1..6`):
 *   1: Bottom Snowball Base
 *   2: Middle Snowball & Striped Scarf
 *   3: Smiling Snowman Head & Carrot Nose
 *   4: Teal & Pink Pom-Pom Winter Beanie
 *   5: Left Twig Arm & Aqua Mitten
 *   6: Right Twig Arm & Aqua Mitten
 */
export function classifySnowmanPart(nx: number, ny: number): 1 | 2 | 3 | 4 | 5 | 6 {
  const dx = nx - 0.5;
  const waistSeamNy = 0.664 - 0.92 * dx * dx;
  if (ny >= waistSeamNy) {
    return 1;
  }

  const armBoundary = 0.282 + Math.max(0, ny - 0.44) * 0.4;
  if (ny < 0.498 && nx < armBoundary) {
    return 5;
  }
  if (ny < 0.498 && nx > 1 - armBoundary) {
    return 6;
  }

  const hatSeamNy = 0.261 + 1.15 * dx * dx;
  if (ny < hatSeamNy) {
    return 4;
  }

  const scarfTopNy = 0.422 - 0.45 * dx * dx;
  if (ny < scarfTopNy) {
    return 3;
  }

  return 2;
}

export function sliceSnowmanIntoSixPartCanvases(
  cutoutCanvas: HTMLCanvasElement
): HTMLCanvasElement[] {
  const w = cutoutCanvas.width;
  const h = cutoutCanvas.height;
  const srcCtx = cutoutCanvas.getContext("2d");
  if (!srcCtx) return [];

  const srcData = srcCtx.getImageData(0, 0, w, h).data;

  const partCanvases: HTMLCanvasElement[] = [];
  const partContexts: CanvasRenderingContext2D[] = [];
  const partImages: ImageData[] = [];

  for (let i = 0; i < 6; i++) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d")!;
    partCanvases.push(c);
    partContexts.push(ctx);
    partImages.push(ctx.createImageData(w, h));
  }

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4;
      const alpha = srcData[p + 3];
      if (alpha === 0) continue;

      const partNum = classifySnowmanPart(x / w, ny);
      const dst = partImages[partNum - 1].data;
      dst[p] = srcData[p];
      dst[p + 1] = srcData[p + 1];
      dst[p + 2] = srcData[p + 2];
      dst[p + 3] = alpha;
    }
  }

  for (let i = 0; i < 6; i++) {
    partContexts[i].putImageData(partImages[i], 0, 0);
  }

  return partCanvases;
}
