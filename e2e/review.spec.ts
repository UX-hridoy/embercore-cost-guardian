/**
 * Review and stop (Figma 02.1 to 02.7, 02.17, 06.1): open the panel from
 * "Review & fix" and from a link, approve, watch the steps, done, close,
 * the toast, Undo from the toast and the undo steps, "running again"; stop
 * without snapshot; Snooze; Dismiss with a reason. After each change, the
 * dashboard and the findings page must agree with what happened.
 */
import { expect, test, type Page } from "@playwright/test";

import {
  HERO,
  advance,
  dashboardPath,
  dashboardReady,
  open,
  panel,
  tabCount,
  toasts,
} from "./support/app";

/** Approves the open hero panel and lets the stop finish (2 min 48 s). */
async function approveAndFinish(page: Page) {
  await panel(page).getByRole("button", { name: "Snapshot & stop" }).click();
  await expect(panel(page).getByRole("heading", { name: "Stopping 3 idle H100s" })).toBeVisible();
  await advance(page, "03:00");
  await expect(panel(page).getByRole("heading", { name: "3 H100s stopped" })).toBeVisible();
}

test.describe("opening the review panel", () => {
  test("from Review & fix on the Idle Watchdog card, with the finding in the address", async ({
    page,
  }) => {
    await open(page, dashboardPath("monday-morning"));
    await dashboardReady(page);
    await page.getByRole("link", { name: "Review & fix" }).click();
    await expect(page).toHaveURL(new RegExp(`finding=${HERO}`));
    await expect(panel(page)).toBeVisible();
    await expect(panel(page).getByRole("heading", { name: "3 H100s look idle" })).toBeVisible();
  });

  test("from a link straight to the finding", async ({ page }) => {
    await open(page, dashboardPath("monday-morning", HERO));
    await expect(panel(page).getByRole("heading", { name: "3 H100s look idle" })).toBeVisible();
    // The plan's honesty rules are on the proposal (agent-behavior.md, 6).
    await expect(panel(page)).toContainText("up to $214.88/day");
    await expect(panel(page)).toContainText("If it stays idle");
    await expect(panel(page)).toContainText("running programs are not");
    await expect(panel(page)).toContainText("Undo is guaranteed for 10 minutes");
  });

  test("the Back button closes the panel", async ({ page }) => {
    await open(page, dashboardPath("monday-morning"));
    await dashboardReady(page);
    await page.getByRole("link", { name: "Review & fix" }).click();
    await expect(panel(page)).toBeVisible();
    await page.goBack();
    await expect(panel(page)).toHaveCount(0);
    await expect(page).not.toHaveURL(/finding=/);
  });

  test("Cancel and Escape close the panel without acting", async ({ page }) => {
    await open(page, dashboardPath("monday-morning", HERO));
    await panel(page).getByRole("button", { name: "Cancel" }).click();
    await expect(panel(page)).toHaveCount(0);
    expect(await tabCount(page, /Needs you/)).toBe(2);
    await page.getByRole("link", { name: "Review & fix" }).click();
    await expect(panel(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel(page)).toHaveCount(0);
  });
});

test.describe("approve, done, undo", () => {
  test("approve: the steps advance one by one, then Done", async ({ page }) => {
    await open(page, dashboardPath("monday-morning", HERO));
    await panel(page).getByRole("button", { name: "Snapshot & stop" }).click();
    const steps = panel(page).getByRole("region", { name: "Progress" }).getByRole("listitem");
    await expect(steps).toHaveCount(4);
    await advance(page, 5000);
    await expect(steps.nth(0)).toContainText("Done");
    await expect(steps.nth(1)).toContainText("Running");
    await expect(steps.nth(2)).toContainText("Not started");
    await advance(page, "02:00");
    await expect(steps.nth(1)).toContainText("Done");
    await expect(steps.nth(2)).toContainText(/Running|Done/);
    await advance(page, "01:00");
    await expect(panel(page).getByRole("heading", { name: "3 H100s stopped" })).toBeVisible();
    await expect(panel(page)).toContainText("took 2 min 48 s");
    await expect(panel(page).getByRole("button", { name: /^Undo/ })).toBeVisible();
  });

  test("close after Done shows the toast; Undo from the toast restarts and runs again", async ({
    page,
  }) => {
    await open(page, dashboardPath("monday-morning", HERO));
    await approveAndFinish(page);
    await panel(page).getByRole("button", { name: "Done" }).click();
    await expect(panel(page)).toHaveCount(0);

    const toast = toasts(page).getByRole("listitem").filter({ hasText: "3 H100s stopped" });
    await expect(toast).toBeVisible();
    await expect(toast).toContainText("Saving up to $214.88 a day.");

    // The dashboard follows: the cluster is no longer wasting money, and the
    // finding left "Needs you" for "Done".
    await expect(page.getByText("Wasted right now · 0 idle GPUs")).toBeVisible();
    expect(await tabCount(page, /Needs you/)).toBe(1);
    expect(await tabCount(page, /Done/)).toBe(15);

    await toast.getByRole("button", { name: "Undo" }).click();
    // Undo shows its progress in the panel (02.5).
    await expect(panel(page)).toBeVisible();
    await expect(panel(page)).toContainText(/Restarting|Undoing|Check the GPUs are still held/);
    await advance(page, "02:00");
    await expect(panel(page)).toContainText(/running again/i);
    await expect(panel(page)).toContainText(
      /Programs were not restored|running programs are not restored/i,
    );

    // Back to Watching ("just started" for 30 minutes), and billed again.
    await panel(page)
      .getByRole("button", { name: /^Close/ })
      .first()
      .click();
    await expect(page.getByText("Burn rate · 12 of 12 GPUs working")).toBeVisible();
    await expect(page.getByText("$31.20").first()).toBeVisible();
    await expect.poll(() => tabCount(page, /Done/)).toBe(14);
    expect(await tabCount(page, /Watching/)).toBe(2);
  });

  test("Undo from the panel within the window", async ({ page }) => {
    await open(page, dashboardPath("monday-morning", HERO));
    await approveAndFinish(page);
    await panel(page).getByRole("button", { name: /^Undo/ }).click();
    await expect(panel(page).getByRole("heading", { name: "Restarting 3 H100s" })).toBeVisible();
    const undo = panel(page).getByRole("listitem");
    await expect(undo.first()).toContainText("Check the GPUs are still held for you");
    await advance(page, "02:00");
    await expect(panel(page)).toContainText(/running again/i);
  });

  test("after the 10-minute window, Undo is no longer offered (02.7)", async ({ page }) => {
    await open(page, dashboardPath("monday-morning", HERO));
    await approveAndFinish(page);
    await advance(page, "10:30");
    await expect(panel(page).getByRole("button", { name: /^Undo/ })).toHaveCount(0);
    await expect(panel(page)).toContainText(
      /restart (from the snapshot )?when H100s are available/i,
    );
  });

  test("the activity log records the approval and every step", async ({ page }) => {
    await open(page, dashboardPath("monday-morning", HERO));
    await approveAndFinish(page);
    await panel(page).getByRole("link", { name: "View in activity" }).click();
    await expect(page).toHaveURL(/\/activity/);
    const log = page.getByRole("region", { name: "Activity log" });
    await expect(log).toContainText("Sam approved");
    await expect(log).toContainText(/Snapshot (saved|created)/);
    await expect(log).toContainText(/stopped/);
    await expect(log).toContainText(/Billing (has )?stopped|billing stopped/i);
  });
});

test.describe("stop without snapshot (02.17, B5)", () => {
  test("asks a second time with focus on Cancel, then stops in three steps", async ({ page }) => {
    await open(page, dashboardPath("monday-morning", HERO));
    await panel(page).getByRole("button", { name: "More" }).click();
    await page.getByRole("menuitem", { name: "Stop without snapshot…" }).click();
    const confirm = page.getByRole("alertdialog", { name: "Stop without a safety copy?" });
    await expect(confirm).toBeVisible();
    await expect(confirm.getByRole("button", { name: "Cancel" })).toBeFocused();
    await expect(confirm).toContainText("there is no way back");

    // A reflex Enter cancels.
    await page.keyboard.press("Enter");
    await expect(confirm).toHaveCount(0);
    await expect(panel(page).getByRole("heading", { name: "3 H100s look idle" })).toBeVisible();

    await panel(page).getByRole("button", { name: "More" }).click();
    await page.getByRole("menuitem", { name: "Stop without snapshot…" }).click();
    await confirm.getByRole("button", { name: "Stop without snapshot" }).click();
    await expect(panel(page).getByRole("heading", { name: "Stopping 3 idle H100s" })).toBeVisible();
    const steps = panel(page).getByRole("listitem");
    await expect(steps).toHaveCount(3);
    await advance(page, "02:00");
    await expect(panel(page).getByRole("heading", { name: "3 H100s stopped" })).toBeVisible();
    await expect(panel(page)).not.toContainText("Take a snapshot of the disk");
  });
});

test.describe("snooze and dismiss (06.1)", () => {
  test("Snooze for an hour hides the finding from Needs you", async ({ page }) => {
    await open(page, dashboardPath("monday-morning"));
    await dashboardReady(page);
    await expect.poll(() => tabCount(page, /Needs you/)).toBe(2);
    await page.getByRole("button", { name: "Snooze" }).first().click();
    await page.getByRole("menuitem", { name: /In 1 hour/ }).click();
    await expect(page.getByRole("heading", { name: "3 H100s look idle" })).toHaveCount(0);
    await expect.poll(() => tabCount(page, /Needs you/)).toBe(1);
    // It comes back once the hour has passed (the dashboard refetches each minute).
    await advance(page, "01:01:00");
    await advance(page, "01:05");
    await expect(page.getByRole("heading", { name: "3 H100s look idle" })).toBeVisible();
    await expect.poll(() => tabCount(page, /Needs you/)).toBe(2);
  });

  test("Dismiss with 'It is actually busy' mutes it and moves it to Done", async ({ page }) => {
    await open(page, dashboardPath("monday-morning", HERO));
    await panel(page).getByRole("button", { name: "More" }).click();
    await page.getByRole("menuitem", { name: "Dismiss…" }).click();
    const dialog = page.getByRole("dialog", { name: "Why dismiss this finding?" });
    await expect(dialog.getByRole("radio", { name: "It is actually busy" })).toBeChecked();
    await dialog.getByRole("button", { name: "Dismiss" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect.poll(() => tabCount(page, /Needs you/)).toBe(1);
    expect(await tabCount(page, /Done/)).toBe(15);

    await page.getByRole("link", { name: "Guardian findings" }).click();
    await expect(page).toHaveURL(/\/cost-guardian\/findings/);
    await page.getByRole("tab", { name: /Done/ }).filter({ visible: true }).click();
    const first = page
      .getByRole("table", { name: /Guardian findings/ })
      .filter({ visible: true })
      .getByRole("rowgroup")
      .nth(1)
      .getByRole("row")
      .first();
    await expect(first).toContainText("training-cluster-2");
    // Edge case A15: the Done row says it is muted, and until when (7 days).
    await expect(first).toContainText("Muted");
    await expect(first).toContainText("Until 1 Dec");
  });

  test("Dismiss with 'Not now' hides it without muting", async ({ page }) => {
    await open(page, dashboardPath("monday-morning", HERO));
    await panel(page).getByRole("button", { name: "More" }).click();
    await page.getByRole("menuitem", { name: "Dismiss…" }).click();
    const dialog = page.getByRole("dialog", { name: "Why dismiss this finding?" });
    await dialog.getByRole("radio", { name: "Not now" }).click();
    await dialog.getByRole("button", { name: "Dismiss" }).click();
    await expect.poll(() => tabCount(page, /Needs you/)).toBe(1);
  });

  test("Mark as protected moves the finding to Watching and lists it in Guardrails", async ({
    page,
  }) => {
    await open(page, dashboardPath("monday-morning", HERO));
    await panel(page).getByRole("button", { name: "More" }).click();
    await page.getByRole("menuitem", { name: "Mark as protected" }).click();
    await expect.poll(() => tabCount(page, /Needs you/)).toBe(1);
    expect(await tabCount(page, /Watching/)).toBe(2);
    await page.keyboard.press("Escape");
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Guardrails" })
      .click();
    await expect(page.getByRole("region", { name: "Protected resources" })).toContainText(
      "training-cluster-2",
    );
  });
});
