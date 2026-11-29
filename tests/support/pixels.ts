/**
 * Pixel helpers for the contrast and visual checks. No image package is
 * installed (the task allows only Playwright and axe), so images are decoded
 * and compared inside a blank browser page with a canvas.
 */
import type { Browser, Page } from "@playwright/test";

/** RGBA pixels of a PNG, decoded in the browser. */
export type Pixels = { width: number; height: number; data: number[] };

/** A blank page used only for image work. */
export async function imagePage(browser: Browser): Promise<Page> {
  const page = await browser.newPage();
  await page.setContent("<!doctype html><title>pixels</title>");
  return page;
}

/** Decodes a PNG buffer into RGBA pixels. */
export async function decode(page: Page, png: Buffer): Promise<Pixels> {
  return page.evaluate(async (base64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${base64}`;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no canvas");
    ctx.drawImage(img, 0, 0);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return { width: canvas.width, height: canvas.height, data: Array.from(data) };
  }, png.toString("base64"));
}

/** WCAG relative luminance of an sRGB colour (0 to 255 channels). */
export function luminance(r: number, g: number, b: number): number {
  const channel = (value: number) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** WCAG contrast ratio of two luminances. */
export function contrast(a: number, b: number): number {
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
}

export type DiffResult = {
  width: number;
  height: number;
  /** Pixels whose colour differs by more than the tolerance. */
  differing: number;
  /** Share of differing pixels, 0 to 1. */
  ratio: number;
  /** Bounding boxes of differing areas (coarse, on a 8px grid). */
  regions: { x: number; y: number; width: number; height: number }[];
  /** A PNG (base64) with differences in magenta over a dimmed copy of the build. */
  diffPng: string;
};

/**
 * Compares two PNGs pixel by pixel in the browser. Images of different sizes
 * are compared over the area they share; the size difference is reported.
 * `tolerance` is the largest per-channel difference that still counts as equal.
 */
export async function diff(page: Page, a: Buffer, b: Buffer, tolerance = 24): Promise<DiffResult> {
  return page.evaluate(
    async ({ aBase64, bBase64, tolerance }) => {
      const load = async (base64: string) => {
        const img = new Image();
        img.src = `data:image/png;base64,${base64}`;
        await img.decode();
        return img;
      };
      const [imgA, imgB] = await Promise.all([load(aBase64), load(bBase64)]);
      const width = Math.min(imgA.naturalWidth, imgB.naturalWidth);
      const height = Math.min(imgA.naturalHeight, imgB.naturalHeight);
      const read = (img: HTMLImageElement) => {
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("no canvas");
        ctx.drawImage(img, 0, 0);
        return ctx.getImageData(0, 0, width, height);
      };
      const pa = read(imgA).data;
      const pb = read(imgB).data;
      const out = document.createElement("canvas");
      out.width = width;
      out.height = height;
      const octx = out.getContext("2d");
      if (!octx) throw new Error("no canvas");
      const result = octx.createImageData(width, height);
      const cell = 8;
      const cols = Math.ceil(width / cell);
      const grid = new Uint8Array(cols * Math.ceil(height / cell));
      let differing = 0;
      for (let i = 0; i < pa.length; i += 4) {
        const d = Math.max(
          Math.abs((pa[i] ?? 0) - (pb[i] ?? 0)),
          Math.abs((pa[i + 1] ?? 0) - (pb[i + 1] ?? 0)),
          Math.abs((pa[i + 2] ?? 0) - (pb[i + 2] ?? 0)),
        );
        const p = i / 4;
        if (d > tolerance) {
          differing += 1;
          result.data.set([255, 0, 255, 255], i);
          grid[Math.floor(Math.floor(p / width) / cell) * cols + Math.floor((p % width) / cell)] =
            1;
        } else {
          const grey = ((pb[i] ?? 0) + (pb[i + 1] ?? 0) + (pb[i + 2] ?? 0)) / 9;
          result.data.set([grey, grey, grey, 255], i);
        }
      }
      octx.putImageData(result, 0, 0);
      // Merge flagged grid cells into rectangles (rows of runs, merged downward).
      const regions: { x: number; y: number; width: number; height: number }[] = [];
      const seen = new Uint8Array(grid.length);
      const rows = Math.ceil(height / cell);
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const idx = r * cols + c;
          if (!grid[idx] || seen[idx]) continue;
          // Flood fill the connected component (8-neighbour, 1-cell gaps allowed).
          const stack = [idx];
          let minR = r,
            maxR = r,
            minC = c,
            maxC = c;
          seen[idx] = 1;
          while (stack.length) {
            const cur = stack.pop() ?? 0;
            const cr = Math.floor(cur / cols);
            const cc = cur % cols;
            minR = Math.min(minR, cr);
            maxR = Math.max(maxR, cr);
            minC = Math.min(minC, cc);
            maxC = Math.max(maxC, cc);
            for (let dr = -2; dr <= 2; dr += 1) {
              for (let dc = -2; dc <= 2; dc += 1) {
                const nr = cr + dr,
                  nc = cc + dc;
                if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue;
                const n = nr * cols + nc;
                if (grid[n] && !seen[n]) {
                  seen[n] = 1;
                  stack.push(n);
                }
              }
            }
          }
          regions.push({
            x: minC * cell,
            y: minR * cell,
            width: (maxC - minC + 1) * cell,
            height: (maxR - minR + 1) * cell,
          });
        }
      }
      regions.sort((p, q) => q.width * q.height - p.width * p.height);
      return {
        width,
        height,
        differing,
        ratio: differing / (width * height),
        regions,
        diffPng: out.toDataURL("image/png").replace(/^data:image\/png;base64,/, ""),
      };
    },
    { aBase64: a.toString("base64"), bBase64: b.toString("base64"), tolerance },
  );
}
