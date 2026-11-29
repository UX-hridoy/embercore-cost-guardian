/**
 * Dashboard (Figma 01.1 to 01.12): every state loads from its scenario, at
 * 1440 and 1024 wide, without sideways scroll.
 */
import { expect, test, type Page } from "@playwright/test";

import { advance, dashboardPath, hasNoSidewaysScroll, open } from "./support/app";

type State = {
  scenario: string;
  /** What must be on screen once the state has loaded. */
  check: (page: Page) => Promise<void>;
};

const heading = (page: Page, name: string | RegExp) =>
  expect(page.getByRole("heading", { name }).first()).toBeVisible();

const STATES: State[] = [
  {
    scenario: "monday-morning",
    check: async (page) => {
      await heading(page, "3 H100s look idle");
      await heading(page, "Budget runs out Wednesday afternoon");
      await expect(
        page.getByText("Stopping the idle cluster moves this to Thursday."),
      ).toBeVisible();
      await expect(page.getByRole("status").first()).toHaveText("Guardian is watching");
    },
  },
  {
    scenario: "loading-slow",
    check: async (page) => {
      await expect(
        page.getByRole("status").filter({ hasText: "Loading Cost Guardian" }),
      ).toBeAttached();
      // Then the data arrives.
      await advance(page, 4000);
      await heading(page, "3 H100s look idle");
    },
  },
  {
    scenario: "first-use",
    check: async (page) => {
      await heading(page, "Guardian is getting started");
      await heading(page, "No budget yet");
      await heading(page, "No findings yet");
    },
  },
  {
    scenario: "all-clear",
    check: async (page) => {
      await heading(page, "All clear");
      await heading(page, "On track for November");
    },
  },
  {
    scenario: "stale-data",
    check: async (page) => {
      await expect(page.getByText(/Data is 1\d minutes old/).first()).toBeVisible();
      await expect(page.getByRole("button", { name: "Review & fix" })).toBeDisabled();
      await expect(page.getByText("Waiting for fresh data.")).toBeVisible();
    },
  },
  {
    scenario: "no-budget",
    check: async (page) => {
      await heading(page, "No budget yet");
      await expect(page.getByRole("button", { name: "Set a budget" })).toBeVisible();
    },
  },
  {
    scenario: "on-track",
    check: async (page) => {
      await heading(page, "On track for November");
      await expect(page.getByText("Budget used · 59%")).toBeVisible();
    },
  },
  {
    scenario: "over-budget",
    check: async (page) => {
      await heading(page, "Over budget by $12.40");
      await expect(page.getByText(/nothing was stopped/i).first()).toBeVisible();
    },
  },
  {
    scenario: "stress-test",
    check: async (page) => {
      await expect(page.getByText("10 of 1,217 findings")).toBeVisible();
      await expect(page.getByText("Page 1 of 122")).toBeVisible();
    },
  },
];

for (const width of [1440, 1024]) {
  test.describe(`at ${width} wide`, () => {
    test.use({ viewport: { width, height: 900 } });

    for (const state of STATES) {
      test(`${state.scenario} loads without sideways scroll`, async ({ page }) => {
        await open(page, dashboardPath(state.scenario));
        await state.check(page);
        expect(await hasNoSidewaysScroll(page)).toBe(true);
      });
    }

    test("load-error shows the error with Try again, which recovers nothing stale", async ({
      page,
    }) => {
      await open(page, dashboardPath("load-error"));
      const alert = page.getByRole("alert").filter({ hasText: "Couldn’t load Cost Guardian" });
      await expect(alert).toBeVisible();
      await expect(
        page.getByText("No numbers are shown, because they could be out of date."),
      ).toBeVisible();
      await expect(page.getByText("$8,240.00")).toHaveCount(0);
      await expect(page.getByRole("status").first()).toHaveText("Guardian is not connected");
      await alert.getByRole("button", { name: "Try again" }).click();
      // The scenario keeps failing, so the error stays and no figures appear.
      await expect(alert).toBeVisible();
      expect(await hasNoSidewaysScroll(page)).toBe(true);
    });

    test("paused shows the banner, and Resume brings Guardian back", async ({ page }) => {
      await open(page, dashboardPath("paused"));
      await expect(
        page.getByText("Paused by Sam at 07:14. No new findings until you resume."),
      ).toBeVisible();
      await expect(page.getByRole("status").first()).toHaveText("Guardian is paused");
      expect(await hasNoSidewaysScroll(page)).toBe(true);
      await page.getByRole("button", { name: "Resume" }).click();
      await expect(page.getByRole("status").first()).toHaveText("Guardian is watching");
      await expect(page.getByText(/No new findings until you resume/)).toHaveCount(0);
    });
  });
}

test("monday-morning: the findings table pages forward and back", async ({ page }) => {
  await open(page, dashboardPath("monday-morning"));
  await expect(page.getByText("10 of 17 findings")).toBeVisible();
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(page.getByText("Page 2 of 2")).toBeVisible();
  await page.getByRole("button", { name: "Previous page" }).click();
  await expect(page.getByText("Page 1 of 2")).toBeVisible();
});

test("an unknown finding in the address shows a not-found panel, not a crash", async ({ page }) => {
  await open(page, "/cost-guardian?scenario=monday-morning&finding=ins_nope");
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog")).toContainText(
    /not found|no longer|can’t find|couldn’t find/i,
  );
});
