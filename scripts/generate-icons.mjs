/**
 * Makes the PNG and ICO copies of the favicon from `src/app/icon.svg`:
 *
 * - `src/app/favicon.ico`: 16, 32 and 48px, for browsers and tools that
 *   ask for `/favicon.ico` directly.
 * - `src/app/apple-icon.png`: 180px, for "Add to Home Screen" on iPhone
 *   and iPad. Square, with no rounded corners: iOS rounds it itself.
 *
 * Run after changing the SVG: `npm run icons`. It draws the SVG in the
 * Chromium that Playwright already installs, so no image package is needed.
 */
import { readFile, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const svg = await readFile("src/app/icon.svg", "utf8");
// The Apple icon fills the square; iOS applies its own corner shape.
const squareSvg = svg.replace(/ rx="[\d.]+"/, "");

const browser = await chromium.launch();
const page = await browser.newPage();

/** Draws an SVG at `size` × `size` pixels and returns it as a PNG. */
async function render(source, size) {
  await page.setViewportSize({ width: size, height: size });
  const dataUrl = `data:image/svg+xml;base64,${Buffer.from(source).toString("base64")}`;
  await page.setContent(
    `<style>*{margin:0}img{display:block}</style><img src="${dataUrl}" width="${size}" height="${size}">`,
  );
  await page.locator("img").evaluate((img) => img.decode());
  return page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
}

/**
 * Packs PNG images into one ICO file. The ICO format allows PNG data inside
 * it: a 6-byte header, a 16-byte entry per image, then the images.
 */
function ico(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(images.length, 4);
  let offset = 6 + 16 * images.length;
  const entries = images.map(({ size, png }) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0); // width
    entry.writeUInt8(size >= 256 ? 0 : size, 1); // height
    entry.writeUInt8(0, 2); // no palette
    entry.writeUInt8(0, 3); // reserved
    entry.writeUInt16LE(1, 4); // color planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += png.length;
    return entry;
  });
  return Buffer.concat([header, ...entries, ...images.map(({ png }) => png)]);
}

const sizes = [16, 32, 48];
const images = [];
for (const size of sizes) images.push({ size, png: await render(svg, size) });
await writeFile("src/app/favicon.ico", ico(images));
await writeFile("src/app/apple-icon.png", await render(squareSvg, 180));

await browser.close();
console.log("Wrote src/app/favicon.ico (16, 32, 48) and src/app/apple-icon.png (180)");
