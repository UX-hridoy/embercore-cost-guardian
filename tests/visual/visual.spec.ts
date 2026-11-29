/**
 * Visual comparison with Figma (Phase 6). Each key frame was exported from
 * Figma file yIa9KTivOAEPgLjszSBXwc at 1x into `tests/visual/figma/`. The
 * built state is opened at the frame's size with the fake clock (so times
 * match where possible), screenshotted, and compared pixel by pixel.
 *
 * Output per frame in `tests/visual/output/<frame>/`: figma.png, build.png,
 * diff.png (differences in magenta over a dimmed build) and regions.json
 * (the bounding boxes of differing areas). `tests/visual/output/summary.json`
 * collects every frame.
 *
 * A frame fails when more than 8% of its pixels differ (see THRESHOLD). Figma's table
 * rows, chart shapes and some sample figures are representative samples
 * (decisions 68, 73), so a small residue is expected; every failing frame
 * is read by a person and classified in tests/reports/visual.md.
 */
import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

import { advance, dashboardPath, open, panel } from "../../e2e/support/app";
import { diff, imagePage } from "../support/pixels";

const FIGMA = path.join("tests", "visual", "figma");
const OUT = path.join("tests", "visual", "output");
/**
 * Figma and Chrome draw text edges differently, so identical layouts still
 * differ on 2 to 6% of pixels (measured on matching frames). Above 8% the
 * layout itself differs. Every frame, passing or not, is also read by eye.
 */
const THRESHOLD = 0.08;

type Frame = { id: string; width: number; height: number; setup: (page: Page) => Promise<void> };

async function settle(page: Page) {
  await page.mouse.move(0, 0);
  await page.clock.runFor(1500);
}

async function dashboard(page: Page, scenario: string) {
  await open(page, dashboardPath(scenario));
  await expect(page.getByRole("heading", { name: "Cost Guardian", level: 1 })).toBeVisible();
  await expect(
    page
      .getByRole("heading", { name: "Overview" })
      .or(page.getByRole("button", { name: "Try again" }))
      .first(),
  ).toBeVisible();
}

async function heroPanel(page: Page, scenario = "monday-morning", finding = "ins_19c") {
  await open(page, dashboardPath(scenario, finding));
  await expect(panel(page).getByRole("heading", { level: 2 }).first()).toBeVisible();
  await page.clock.runFor(1000);
}

async function approve(page: Page, scenario = "monday-morning") {
  await heroPanel(page, scenario);
  await panel(page).getByRole("button", { name: "Snapshot & stop" }).click();
  await expect(panel(page).getByRole("heading", { name: "Stopping 3 idle H100s" })).toBeVisible();
}

const FRAMES: Frame[] = [
  { id: "01.1", width: 1440, height: 1784, setup: (p) => dashboard(p, "monday-morning") },
  { id: "01.2", width: 1440, height: 1672, setup: (p) => dashboard(p, "first-use") },
  { id: "01.4", width: 1440, height: 1672, setup: (p) => dashboard(p, "all-clear") },
  { id: "01.5", width: 1440, height: 1862, setup: (p) => dashboard(p, "stale-data") },
  { id: "01.6", width: 1440, height: 1862, setup: (p) => dashboard(p, "paused") },
  { id: "01.7", width: 1440, height: 720, setup: (p) => dashboard(p, "load-error") },
  {
    id: "01.8",
    width: 1440,
    height: 720,
    setup: async (p) => {
      await open(p, "/cost-guardian/findings?scenario=blocked-findings&tab=watching");
      await expect(p.getByRole("table", { name: /Guardian findings/ })).toBeVisible();
    },
  },
  {
    id: "01.9",
    width: 1440,
    height: 720,
    setup: async (p) => {
      await open(p, "/cost-guardian/findings?scenario=monday-morning&tab=done");
      await expect(p.getByRole("table", { name: /Guardian findings/ })).toBeVisible();
    },
  },
  { id: "01.12", width: 1024, height: 2871, setup: (p) => dashboard(p, "monday-morning") },
  { id: "02.1", width: 1440, height: 1500, setup: (p) => heroPanel(p) },
  {
    id: "02.2",
    width: 1440,
    height: 1240,
    setup: async (p) => {
      await approve(p);
      await advance(p, 40_000);
    },
  },
  {
    id: "02.3",
    width: 1440,
    height: 1240,
    setup: async (p) => {
      await approve(p);
      await advance(p, "02:50");
    },
  },
  { id: "02.9", width: 1440, height: 1560, setup: (p) => heroPanel(p, "medium-confidence") },
  {
    id: "02.14",
    width: 1440,
    height: 1240,
    setup: async (p) => {
      await approve(p, "raced");
      await advance(p, 6000);
    },
  },
  {
    id: "02.16",
    width: 1440,
    height: 1240,
    setup: async (p) => {
      await approve(p, "snapshot-failure");
      await advance(p, "01:00");
    },
  },
  {
    id: "03.1",
    width: 1440,
    height: 1420,
    setup: (p) => heroPanel(p, "monday-morning", "ins_20a"),
  },
  {
    id: "03.3",
    width: 1440,
    height: 1420,
    setup: async (p) => {
      await heroPanel(p, "monday-morning", "ins_20a");
      await panel(p).getByRole("button", { name: "Approve pause rule" }).click();
      await expect(panel(p).getByRole("heading", { name: "The pause rule is on" })).toBeVisible();
    },
  },
  {
    id: "04.1",
    width: 1440,
    height: 1268,
    setup: async (p) => {
      await open(p, "/guardrails?scenario=monday-morning");
      await expect(p.getByRole("textbox", { name: "Monthly limit" })).toBeVisible();
    },
  },
  {
    id: "04.2",
    width: 1440,
    height: 1370,
    setup: async (p) => {
      await open(p, "/guardrails?scenario=monday-morning");
      await p.getByRole("textbox", { name: "Monthly limit" }).fill("$14,000");
      await p.getByRole("textbox", { name: "Warn me" }).fill("120%");
      await p.getByRole("textbox", { name: "Warn me" }).blur();
      await expect(p.getByText("Must be below 95%.")).toBeVisible();
    },
  },
  {
    id: "05.1",
    width: 1440,
    height: 999,
    setup: async (p) => {
      // The frame shows the hero approved at 08:11:30 (build log, decision 68).
      await open(p, dashboardPath("monday-morning"));
      await expect(p.getByRole("link", { name: "Review & fix" })).toBeVisible();
      await advance(p, "07:25");
      await p.getByRole("link", { name: "Review & fix" }).click();
      await panel(p).getByRole("button", { name: "Snapshot & stop" }).click();
      await expect(panel(p).getByRole("heading", { name: "Stopping 3 idle H100s" })).toBeVisible();
      await advance(p, "03:00");
      await panel(p).getByRole("link", { name: "View in activity" }).click();
      await expect(p.getByRole("region", { name: "Activity log" })).toBeVisible();
    },
  },
  {
    id: "05.2",
    width: 1440,
    height: 829,
    setup: async (p) => {
      await open(p, "/activity?scenario=monday-morning&who=system&period=today");
      await expect(p.getByRole("button", { name: "Clear filters" })).toBeVisible();
    },
  },
];

const summary: Record<string, unknown> = {};

test.describe.configure({ mode: "parallel" });

for (const frame of FRAMES) {
  test.describe(() => {
    test.use({ viewport: { width: frame.width, height: frame.height } });

    test(`visual ${frame.id}`, async ({ page, browser }) => {
      await frame.setup(page);
      await settle(page);
      const build = await page.screenshot({ animations: "disabled", caret: "hide" });
      const figma = fs.readFileSync(path.join(FIGMA, `${frame.id}.png`));
      const pixels = await imagePage(browser);
      const result = await diff(pixels, figma, build);
      await pixels.close();

      const dir = path.join(OUT, frame.id);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, "figma.png"), figma);
      fs.writeFileSync(path.join(dir, "build.png"), build);
      fs.writeFileSync(path.join(dir, "diff.png"), Buffer.from(result.diffPng, "base64"));
      const record = {
        frame: frame.id,
        size: `${result.width}x${result.height}`,
        differingPixels: result.differing,
        differingShare: Math.round(result.ratio * 10000) / 100,
        largestRegions: result.regions.slice(0, 15),
      };
      fs.writeFileSync(path.join(dir, "regions.json"), JSON.stringify(record, null, 2));
      summary[frame.id] = record;
      fs.writeFileSync(path.join(OUT, `summary-${frame.id}.json`), JSON.stringify(record));
      expect(
        result.ratio,
        `${frame.id}: ${record.differingShare}% of pixels differ; see ${dir}/diff.png`,
      ).toBeLessThan(THRESHOLD);
    });
  });
}
