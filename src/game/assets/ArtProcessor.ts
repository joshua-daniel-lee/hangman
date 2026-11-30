/**
 * Lightweight HTML5 Canvas slicer for the pre-cutout `/art/stage/snowman.webp` asset.
 *
 * Exterior white removal and Retina resizing are pre-computed offline by `npm run art:clean`,
 * so startup only slices the transparent Snowman into 6 non-overlapping ground-up parts:
 *   1: Bottom Snowball Base
 *   2: Middle Snowball & Striped Scarf
 *   3: Smiling Snowman Head & Carrot Nose
 *   4: Teal & Pink Pom-Pom Winter Beanie
 *   5: Left Twig Arm & Aqua Mitten
 *   6: Right Twig Arm & Aqua Mitten
 */

export const SNOWMAN_CANVAS_WIDTH = 540;
export const SNOWMAN_CANVAS_HEIGHT = 805;

export function rasterizePreCutoutCanvas(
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
  return canvas;
}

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
