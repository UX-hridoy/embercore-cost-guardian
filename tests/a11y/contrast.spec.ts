/**
 * Text contrast (WCAG 1.4.3, AA) where axe cannot judge it: text on the
 * gradient callouts and banners, the dotted stat cards, gradient buttons,
 * toasts, and any node axe reports as "needs review" for colour contrast.
 *
 * Method: read each text's colour and size, make all text transparent,
 * screenshot the exact area behind the text, and compute the contrast of
 * the text colour against every background pixel there. The 2nd-percentile
 * (near worst) ratio must reach 4.5:1, or 3:1 for large text (24px, or
 * 18.66px bold). Disabled controls are exempt, as WCAG allows.
 * Borders are not measured (owner decision: soft borders).
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

import { contrast, decode, imagePage, luminance } from "../support/pixels";
import { STATES } from "./states";

const OUT = path.join("tests", "output", "contrast");

const CANDIDATES = [
  '[data-slot="callout"]',
  '[data-slot="page-banner"]',
  '[data-slot="stat-card"]',
  '[data-slot="state-message"]',
  '[data-slot="metric-strip"]',
  "[data-sonner-toast]",
  ".bg-brand-gradient",
  '[data-variant="default"][data-slot="button"]',
];

type TextBox = {
  id: number;
  text: string;
  color: [number, number, number, number];
  large: boolean;
  rect: { x: number; y: number; width: number; height: number };
};

for (const state of STATES) {
  test.describe(() => {
    if (state.width) test.use({ viewport: { width: state.width, height: 900 } });

    test(`contrast: ${state.name}`, async ({ page, browser }) => {
      await state.setup(page);
      await page.clock.runFor(600);

      const axe = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
      const incomplete = axe.incomplete.flatMap((r) => r.nodes.map((n) => n.target.join(" ")));
      const selectors = [...CANDIDATES, ...incomplete];

      // Collect leaf text boxes inside the candidates, tagging each element.
      const boxes: TextBox[] = await page.evaluate((selectorList) => {
        const out: TextBox[] = [];
        const seen = new Set<Element>();
        let id = 0;
        const roots = selectorList.flatMap((s) => {
          try {
            return Array.from(document.querySelectorAll(s));
          } catch {
            return [];
          }
        });
        const parse = (value: string): [number, number, number, number] => {
          // Colours mixed with color-mix() come back as oklab(L a b / alpha).
          const ok = value.match(/oklab\(([^)]+)\)/);
          if (ok?.[1]) {
            const [L = 0, A = 0, B = 0, alpha = 1] = ok[1]
              .split(/[ ,/]+/)
              .filter(Boolean)
              .map(Number);
            const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
            const mm = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
            const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
            const lin = [
              4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * s,
              -1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * s,
              -0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * s,
            ];
            const enc = (c: number) => {
              const v = Math.min(1, Math.max(0, c));
              return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
            };
            return [enc(lin[0] ?? 0), enc(lin[1] ?? 0), enc(lin[2] ?? 0), alpha];
          }
          const m = value.match(/rgba?\(([^)]+)\)/);
          if (!m?.[1]) return [0, 0, 0, 1];
          const parts = m[1]
            .split(/[ ,/]+/)
            .filter(Boolean)
            .map(Number);
          return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0, parts[3] ?? 1];
        };
        for (const root of roots) {
          const elements = [root, ...Array.from(root.querySelectorAll("*"))];
          for (const el of elements) {
            if (seen.has(el)) continue;
            const direct = Array.from(el.childNodes).filter(
              (n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? "").trim().length > 0,
            );
            if (!direct.length) continue;
            seen.add(el);
            if (el.closest("[disabled],[aria-disabled='true'],[data-disabled]")) continue;
            // Content behind an open dialog is hidden from everyone (aria-hidden, dimmed): skip it.
            if (el.closest("[aria-hidden='true'],[inert]")) continue;
            const style = getComputedStyle(el);
            if (style.visibility === "hidden" || style.display === "none") continue;
            const range = document.createRange();
            let rect: DOMRect | null = null;
            for (const node of direct) {
              range.selectNodeContents(node);
              const r = range.getBoundingClientRect();
              if (r.width < 1 || r.height < 1) continue;
              rect = rect
                ? new DOMRect(
                    Math.min(rect.x, r.x),
                    Math.min(rect.y, r.y),
                    Math.max(rect.right, r.right) - Math.min(rect.x, r.x),
                    Math.max(rect.bottom, r.bottom) - Math.min(rect.y, r.y),
                  )
                : r;
            }
            if (!rect) continue;
            // Visually hidden (sr-only) text has a 1px box.
            if (rect.width <= 2 || rect.height <= 2) continue;
            // Skip text covered by something else (a toast, a popover) at its centre.
            const hit = document.elementFromPoint(
              rect.x + rect.width / 2,
              rect.y + rect.height / 2,
            );
            if (hit && hit !== el && !el.contains(hit) && !hit.contains(el)) continue;
            let opacity = 1;
            for (let node: Element | null = el; node; node = node.parentElement) {
              opacity *= Number(getComputedStyle(node).opacity || "1");
            }
            const color = parse(style.color);
            color[3] *= opacity;
            const size = parseFloat(style.fontSize);
            const weight = Number(style.fontWeight) || 400;
            el.setAttribute("data-qg-contrast", String(id));
            out.push({
              id,
              text: direct
                .map((n) => n.textContent?.trim())
                .join(" ")
                .slice(0, 60),
              color,
              large: size >= 24 || (size >= 18.66 && weight >= 700),
              rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
            });
            id += 1;
          }
        }
        return out;
      }, selectors);

      // Hide all text (and the caret) so only what is behind it is captured.
      await page.addStyleTag({
        content:
          "*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;caret-color:transparent!important}",
      });
      await page.clock.runFor(100);

      const pixelsPage = await imagePage(browser);
      const failures: { text: string; ratio: number; needed: number; color: string }[] = [];
      const measured: { text: string; ratio: number }[] = [];
      for (const box of boxes) {
        const el = page.locator(`[data-qg-contrast="${box.id}"]`);
        await el.scrollIntoViewIfNeeded().catch(() => undefined);
        const rect = await el.evaluate((node) => {
          const range = document.createRange();
          const rects: DOMRect[] = [];
          for (const child of Array.from(node.childNodes)) {
            if (child.nodeType !== Node.TEXT_NODE || !(child.textContent ?? "").trim()) continue;
            range.selectNodeContents(child);
            rects.push(range.getBoundingClientRect());
          }
          // Cut-off text (an ellipsis) has a text box wider than what is
          // drawn: keep only the part inside the element's own box.
          const own = (node as Element).getBoundingClientRect();
          const x = Math.max(own.x, Math.min(...rects.map((r) => r.x)));
          const y = Math.max(own.y, Math.min(...rects.map((r) => r.y)));
          const right = Math.min(own.right, Math.max(...rects.map((r) => r.right)));
          const bottom = Math.min(own.bottom, Math.max(...rects.map((r) => r.bottom)));
          return { x, y, width: right - x, height: bottom - y };
        });
        const viewport = page.viewportSize() ?? { width: 1440, height: 900 };
        const clip = {
          x: Math.max(0, Math.floor(rect.x)),
          y: Math.max(0, Math.floor(rect.y)),
          width: Math.max(1, Math.min(Math.ceil(rect.width), viewport.width - Math.floor(rect.x))),
          height: Math.max(
            1,
            Math.min(Math.ceil(rect.height), viewport.height - Math.floor(rect.y)),
          ),
        };
        if (clip.width < 2 || clip.height < 2 || clip.y >= viewport.height) continue;
        const png = await page.screenshot({ clip, animations: "disabled" });
        const pixels = await decode(pixelsPage, png);
        const [tr, tg, tb, ta] = box.color;
        const ratios: number[] = [];
        for (let i = 0; i < pixels.data.length; i += 4) {
          const br = pixels.data[i] ?? 0;
          const bg = pixels.data[i + 1] ?? 0;
          const bb = pixels.data[i + 2] ?? 0;
          // The text colour composited over this background pixel.
          const fr = tr * ta + br * (1 - ta);
          const fg = tg * ta + bg * (1 - ta);
          const fb = tb * ta + bb * (1 - ta);
          ratios.push(contrast(luminance(fr, fg, fb), luminance(br, bg, bb)));
        }
        ratios.sort((p, q) => p - q);
        const p2 = ratios[Math.floor(ratios.length * 0.02)] ?? 21;
        const needed = box.large ? 3 : 4.5;
        measured.push({ text: box.text, ratio: Math.round(p2 * 100) / 100 });
        if (p2 < needed) {
          failures.push({
            text: box.text,
            ratio: Math.round(p2 * 100) / 100,
            needed,
            color: `rgba(${box.color.map((c, i) => (i < 3 ? Math.round(c) : c.toFixed(2))).join(",")})`,
          });
        }
      }
      await pixelsPage.close();
      fs.mkdirSync(OUT, { recursive: true });
      fs.writeFileSync(
        path.join(OUT, `${state.name.replace(/[^a-z0-9]+/gi, "-")}.json`),
        JSON.stringify({ state: state.name, failures, measured }, null, 2),
      );
      expect(failures, JSON.stringify(failures, null, 2)).toEqual([]);
    });
  });
}
