/**
 * Every screen state, open panel and dialog the accessibility checks visit.
 * Each entry opens the app at a scenario and brings it to the state.
 * Shared by the axe scan and the contrast check.
 */
import { expect, type Page } from "@playwright/test";

import { advance, dashboardPath, open, panel } from "../../e2e/support/app";

export type ScreenState = {
  /** Figma frame or a short description. */
  name: string;
  setup: (page: Page) => Promise<void>;
  width?: number;
};

const HERO = "ins_19c";

async function dashboard(page: Page, scenario: string) {
  await open(page, dashboardPath(scenario));
  await expect(page.getByRole("heading", { name: "Cost Guardian", level: 1 })).toBeVisible();
  await page.clock.runFor(1500);
}

async function heroPanel(page: Page, scenario = "monday-morning", finding = HERO) {
  await open(page, dashboardPath(scenario, finding));
  await expect(panel(page).getByRole("heading", { level: 2 }).first()).toBeVisible();
  await page.clock.runFor(1500);
}

async function approveHero(page: Page, scenario = "monday-morning") {
  await heroPanel(page, scenario);
  await panel(page).getByRole("button", { name: "Snapshot & stop" }).click();
  await expect(panel(page).getByRole("heading", { name: "Stopping 3 idle H100s" })).toBeVisible();
}

const dashboardScenarios = [
  "monday-morning",
  "first-use",
  "all-clear",
  "stale-data",
  "paused",
  "no-budget",
  "on-track",
  "over-budget",
  "stress-test",
];

export const STATES: ScreenState[] = [
  ...dashboardScenarios.map((scenario) => ({
    name: `dashboard ${scenario}`,
    setup: (page: Page) => dashboard(page, scenario),
  })),
  {
    name: "dashboard monday-morning at 1024 (01.12)",
    width: 1024,
    setup: (page) => dashboard(page, "monday-morning"),
  },
  {
    name: "dashboard loading-slow (01.3, while loading)",
    setup: async (page) => {
      await open(page, dashboardPath("loading-slow"));
      await expect(
        page.getByRole("status").filter({ hasText: "Loading Cost Guardian" }),
      ).toBeAttached();
      await page.clock.runFor(400);
    },
  },
  {
    name: "dashboard load-error (01.7)",
    setup: async (page) => {
      await open(page, dashboardPath("load-error"));
      await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
    },
  },
  ...["all", "needs-you", "watching", "done"].map((tab) => ({
    name: `findings page ${tab}`,
    setup: async (page: Page) => {
      await open(page, `/cost-guardian/findings?scenario=monday-morning&tab=${tab}`);
      await expect(page.getByRole("table", { name: /Guardian findings/ })).toBeVisible();
    },
  })),
  {
    name: "findings page blocked-findings watching (01.8)",
    setup: async (page) => {
      await open(page, "/cost-guardian/findings?scenario=blocked-findings&tab=watching");
      await expect(page.getByRole("table", { name: /Guardian findings/ })).toBeVisible();
    },
  },
  { name: "panel 02.1 proposal", setup: (page) => heroPanel(page) },
  {
    name: "panel 02.2 in progress",
    setup: async (page) => {
      await approveHero(page);
      await advance(page, 6000);
    },
  },
  {
    name: "panel 02.3 done",
    setup: async (page) => {
      await approveHero(page);
      await advance(page, "03:00");
      await expect(panel(page).getByRole("heading", { name: "3 H100s stopped" })).toBeVisible();
    },
  },
  {
    name: "toast 02.4 after closing a finished stop",
    setup: async (page) => {
      await approveHero(page);
      await advance(page, "03:00");
      await panel(page).getByRole("button", { name: "Done" }).click();
      await expect(
        page.getByRole("region", { name: /Notifications/ }).getByRole("listitem"),
      ).toBeVisible();
      // Wait for the panel's dim layer to finish fading out: axe measured the
      // page through it and reported false contrast failures.
      await expect(page.locator('[data-slot="sheet-overlay"]')).toHaveCount(0);
      await expect(page.locator('[data-slot="sheet-content"]')).toHaveCount(0);
    },
  },
  {
    name: "panel 02.5 undo in progress",
    setup: async (page) => {
      await approveHero(page);
      await advance(page, "03:00");
      await panel(page).getByRole("button", { name: /^Undo/ }).click();
      await expect(panel(page).getByRole("heading", { name: "Restarting 3 H100s" })).toBeVisible();
      await advance(page, 6000);
    },
  },
  {
    name: "panel 02.6 undone",
    setup: async (page) => {
      await approveHero(page);
      await advance(page, "03:00");
      await panel(page).getByRole("button", { name: /^Undo/ }).click();
      await expect(panel(page).getByRole("heading", { name: "Restarting 3 H100s" })).toBeVisible();
      await advance(page, "02:00");
    },
  },
  {
    name: "panel 02.7 undo expired",
    setup: async (page) => {
      await approveHero(page);
      await advance(page, "03:00");
      await advance(page, "10:30");
    },
  },
  { name: "panel 02.8 automatic", setup: (page) => heroPanel(page, "automatic-overnight") },
  { name: "panel 02.9 medium", setup: (page) => heroPanel(page, "medium-confidence") },
  { name: "panel 02.10 low", setup: (page) => heroPanel(page, "busy-gpu", "ins_31e") },
  { name: "panel 02.11 limited signals", setup: (page) => heroPanel(page, "limited-signals") },
  { name: "panel 02.12 scratch disk", setup: (page) => heroPanel(page, "scratch-disk") },
  {
    name: "panel 02.13 unused commitment",
    setup: (page) => heroPanel(page, "reserved-and-spot", "ins_51r"),
  },
  {
    name: "panel spot caution (B14)",
    setup: (page) => heroPanel(page, "reserved-and-spot", "ins_52s"),
  },
  { name: "panel stale data (A12)", setup: (page) => heroPanel(page, "stale-data") },
  {
    name: "panel protected (A17)",
    setup: (page) => heroPanel(page, "blocked-findings", "ins_41a"),
  },
  {
    name: "panel 02.14 re-check failed",
    setup: async (page) => {
      await approveHero(page, "raced");
      await advance(page, 6000);
    },
  },
  {
    name: "panel 02.15 already stopped",
    setup: async (page) => {
      await approveHero(page, "raced-teammate");
      await advance(page, 6000);
    },
  },
  {
    name: "panel 02.16 snapshot failed",
    setup: async (page) => {
      await approveHero(page, "snapshot-failure");
      await advance(page, "01:00");
    },
  },
  {
    name: "dialog 02.17 stop without snapshot",
    setup: async (page) => {
      await heroPanel(page);
      await panel(page).getByRole("button", { name: "More" }).click();
      await page.getByRole("menuitem", { name: "Stop without snapshot…" }).click();
      await expect(page.getByRole("alertdialog")).toBeVisible();
      await page.clock.runFor(500);
    },
  },
  {
    name: "panel 02.18 stop failed",
    setup: async (page) => {
      await approveHero(page, "stop-failed");
      await advance(page, "04:30");
    },
  },
  {
    name: "panel 02.19 undo failed",
    setup: async (page) => {
      await approveHero(page, "undo-failed");
      await advance(page, "03:00");
      await panel(page).getByRole("button", { name: /^Undo/ }).click();
      await expect(panel(page).getByRole("heading", { name: "Restarting 3 H100s" })).toBeVisible();
      await advance(page, "00:30");
    },
  },
  {
    name: "menu More (06.1)",
    setup: async (page) => {
      await heroPanel(page);
      await panel(page).getByRole("button", { name: "More" }).click();
      await expect(page.getByRole("menu")).toBeVisible();
      await page.clock.runFor(500);
    },
  },
  {
    name: "menu Snooze (06.1)",
    setup: async (page) => {
      await dashboard(page, "monday-morning");
      await page.getByRole("button", { name: "Snooze" }).first().click();
      await expect(page.getByRole("menu")).toBeVisible();
      await page.clock.runFor(500);
    },
  },
  {
    name: "dialog Dismiss with a reason (06.1)",
    setup: async (page) => {
      await heroPanel(page);
      await panel(page).getByRole("button", { name: "More" }).click();
      await page.getByRole("menuitem", { name: "Dismiss…" }).click();
      await expect(page.getByRole("dialog", { name: "Why dismiss this finding?" })).toBeVisible();
      await page.clock.runFor(500);
    },
  },
  {
    name: "panel 03.1 budget proposal",
    setup: (page) => heroPanel(page, "monday-morning", "ins_20a"),
  },
  {
    name: "panel 03.2 no checkpoint",
    setup: (page) => heroPanel(page, "budget-rule-no-checkpoint", "ins_20a"),
  },
  {
    name: "panel 03.3 rule on",
    setup: async (page) => {
      await heroPanel(page, "monday-morning", "ins_20a");
      await panel(page).getByRole("button", { name: "Approve pause rule" }).click();
      await expect(
        panel(page).getByRole("heading", { name: "The pause rule is on" }),
      ).toBeVisible();
    },
  },
  {
    name: "panel 03.4 job paused",
    setup: async (page) => {
      await heroPanel(page, "budget-day", "ins_20a");
      await panel(page).getByRole("button", { name: "Approve pause rule" }).click();
      await expect(
        panel(page).getByRole("heading", { name: "Pausing finetune-llama-70b" }),
      ).toBeVisible();
      await advance(page, "04:30");
    },
  },
  {
    name: "dialog Raise the budget, with an error (06.1)",
    setup: async (page) => {
      await heroPanel(page, "monday-morning", "ins_20a");
      await panel(page).getByRole("button", { name: "Raise budget" }).click();
      const dialog = page.getByRole("dialog", { name: "Raise the budget" });
      await dialog.getByRole("textbox").fill("9000");
      await dialog.getByRole("button", { name: /^Raise/ }).click();
      await expect(dialog.getByRole("alert")).toBeVisible();
      await page.clock.runFor(500);
    },
  },
  {
    name: "panel unknown finding",
    setup: (page) => heroPanel(page, "monday-morning", "ins_nope"),
  },
  {
    name: "guardrails 04.1",
    setup: async (page) => {
      await open(page, "/guardrails?scenario=monday-morning");
      await expect(page.getByRole("textbox", { name: "Monthly limit" })).toBeVisible();
    },
  },
  {
    name: "guardrails 04.2 unsaved with an error",
    setup: async (page) => {
      await open(page, "/guardrails?scenario=monday-morning");
      await page.getByRole("textbox", { name: "Monthly limit" }).fill("$14,000");
      await page.getByRole("textbox", { name: "Warn me" }).fill("120%");
      await page.getByRole("textbox", { name: "Warn me" }).blur();
      await expect(page.getByText("Must be below 95%.")).toBeVisible();
    },
  },
  {
    name: "guardrails 04.3 saved toast",
    setup: async (page) => {
      await open(page, "/guardrails?scenario=monday-morning");
      await page.getByRole("textbox", { name: "Monthly limit" }).fill("$14,000");
      await page.getByRole("textbox", { name: "Monthly limit" }).blur();
      await page.getByRole("button", { name: "Save changes" }).click();
      await expect(
        page.getByRole("region", { name: /Notifications/ }).getByRole("listitem"),
      ).toBeVisible();
      await page.clock.runFor(500);
    },
  },
  {
    name: "dialog hard stop (06.1)",
    setup: async (page) => {
      await open(page, "/guardrails?scenario=monday-morning");
      await page.getByRole("switch", { name: "Hard stop at 100%" }).click();
      await expect(page.getByRole("alertdialog")).toBeVisible();
      await page.clock.runFor(500);
    },
  },
  {
    name: "dialog Protect a resource (06.1)",
    setup: async (page) => {
      await open(page, "/guardrails?scenario=monday-morning");
      await page.getByRole("button", { name: "Protect a resource" }).click();
      await expect(page.getByRole("dialog", { name: "Protect a resource" })).toBeVisible();
      await page.clock.runFor(500);
    },
  },
  {
    name: "dialog Leave without saving (04.2)",
    setup: async (page) => {
      await open(page, "/guardrails?scenario=monday-morning");
      await page.getByRole("textbox", { name: "Warn me" }).fill("70%");
      await page.getByRole("textbox", { name: "Warn me" }).blur();
      await page
        .getByRole("navigation", { name: "Main" })
        .getByRole("link", { name: "Activity" })
        .click();
      await expect(page.getByRole("alertdialog")).toBeVisible();
      await page.clock.runFor(500);
    },
  },
  {
    name: "guardrails paused",
    setup: async (page) => {
      await open(page, "/guardrails?scenario=paused");
      await expect(page.getByRole("textbox", { name: "Monthly limit" })).toBeVisible();
    },
  },
  {
    name: "guardrails no-budget",
    setup: async (page) => {
      await open(page, "/guardrails?scenario=no-budget");
      await expect(page.getByRole("heading", { name: "Guardrails", level: 1 })).toBeVisible();
      await page.clock.runFor(1500);
    },
  },
  {
    name: "activity 05.1",
    setup: async (page) => {
      await open(page, "/activity?scenario=monday-morning");
      await expect(page.getByRole("region", { name: "Activity log" })).toBeVisible();
    },
  },
  {
    name: "activity 05.2 no results",
    setup: async (page) => {
      await open(page, "/activity?scenario=monday-morning&who=system&period=today");
      await expect(page.getByRole("button", { name: "Clear filters" })).toBeVisible();
    },
  },
  {
    name: "activity export disabled, reason shown on focus (decision 79)",
    setup: async (page) => {
      await open(page, "/activity?scenario=monday-morning&who=system&period=month");
      await expect(page.getByRole("button", { name: "Clear filters" })).toBeVisible();
      await page.getByRole("button", { name: "Export" }).focus();
      await expect(page.getByRole("tooltip")).toBeVisible();
      await page.clock.runFor(500);
    },
  },
  {
    name: "activity export done, toast (decision 79)",
    setup: async (page) => {
      await open(page, "/activity?scenario=monday-morning&period=month");
      await expect(page.getByRole("region", { name: "Activity log" })).toBeVisible();
      await page.getByRole("button", { name: "Export" }).click();
      await expect(page.getByRole("region", { name: /Notifications/ })).toContainText("Exported");
      await page.clock.runFor(500);
    },
  },
  {
    name: "notifications popover (06.1)",
    setup: async (page) => {
      await dashboard(page, "monday-morning");
      await page.getByRole("button", { name: /^Notifications/ }).click();
      await expect(page.getByRole("dialog", { name: "Notifications" })).toBeVisible();
      await page.clock.runFor(500);
    },
  },
  {
    name: "not part of this prototype page",
    setup: async (page) => {
      await open(page, "/not-in-prototype/instances");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    },
  },
];
