/**
 * Failure states (Figma 02.14 to 02.19; edge cases B1, B2, B4, B8, B10):
 * raced, raced-teammate, snapshot-failure (Retry succeeds), stop-failed
 * (Retry), undo-failed (Retry restart). After each, the dashboard and the
 * findings page agree with what happened.
 */
import { expect, test, type Page } from "@playwright/test";

import { HERO, advance, dashboardPath, open, panel, tabCount } from "./support/app";

/** Opens the hero's panel in a scenario and approves it. */
async function approve(page: Page, scenario: string) {
  await open(page, dashboardPath(scenario, HERO));
  await panel(page).getByRole("button", { name: "Snapshot & stop" }).click();
  await expect(panel(page).getByRole("heading", { name: "Stopping 3 idle H100s" })).toBeVisible();
}

test("raced (02.14): the re-check finds it busy, nothing is stopped, and it leaves Needs you", async ({
  page,
}) => {
  await approve(page, "raced");
  await advance(page, 6000);
  await expect(
    panel(page).getByRole("heading", { name: "It became busy, so nothing was stopped" }),
  ).toBeVisible();
  await expect(panel(page)).toContainText("It became busy 40 seconds ago. Nothing was changed.");
  const steps = panel(page).getByRole("listitem");
  await expect(steps.first()).toContainText("Re-check that it is still idle");
  await expect(steps.nth(1)).toContainText("Not started");
  await expect(steps.nth(2)).toContainText("Not started");
  await panel(page).getByRole("button", { name: "Close" }).first().click();
  // The cluster is busy and still running; the finding closed itself.
  await expect.poll(() => tabCount(page, /Needs you/)).toBe(1);
  await expect(page.getByText("Burn rate · 12 of 12 GPUs working")).toBeVisible();
});

test("raced-teammate (02.15): already stopped by Priya", async ({ page }) => {
  await approve(page, "raced-teammate");
  await advance(page, 6000);
  await expect(
    panel(page).getByRole("heading", { name: "Already stopped by Priya" }),
  ).toBeVisible();
  await expect(panel(page)).toContainText("Already stopped by Priya 4 minutes ago.");
  await expect(panel(page)).toContainText("Stopped from the Instances page at");
  await expect(panel(page)).toContainText("with a snapshot.");
  await panel(page).getByRole("button", { name: "Close" }).first().click();
  await expect.poll(() => tabCount(page, /Done/)).toBe(15);
});

test("snapshot-failure (02.16): nothing stopped; Retry snapshot succeeds", async ({ page }) => {
  await approve(page, "snapshot-failure");
  await advance(page, "01:00");
  await expect(
    panel(page).getByRole("heading", { name: "Snapshot failed, so nothing was stopped" }),
  ).toBeVisible();
  await expect(panel(page)).toContainText("still running and still billed");
  await expect(panel(page).getByRole("alert")).toContainText("SNAP-409");
  await expect(panel(page).getByRole("button", { name: "Stop without snapshot" })).toBeVisible();
  // Still idle and billed on the dashboard behind.
  await expect(page.getByText("Wasted right now · 3 idle GPUs")).toBeAttached();

  await panel(page).getByRole("button", { name: "Retry snapshot" }).click();
  await expect(panel(page).getByRole("heading", { name: "Stopping 3 idle H100s" })).toBeVisible();
  await advance(page, "03:00");
  await expect(panel(page).getByRole("heading", { name: "3 H100s stopped" })).toBeVisible();
  await expect(panel(page)).toContainText("Take a snapshot of the disk");
});

test("snapshot-failure: Stop without snapshot asks again, Cancel first", async ({ page }) => {
  await approve(page, "snapshot-failure");
  await advance(page, "01:00");
  await panel(page).getByRole("button", { name: "Stop without snapshot" }).click();
  const confirm = page.getByRole("alertdialog");
  await expect(confirm.getByRole("button", { name: "Cancel" })).toBeFocused();
  await confirm.getByRole("button", { name: "Stop without snapshot" }).click();
  await expect(panel(page).getByRole("heading", { name: "Stopping 3 idle H100s" })).toBeVisible();
  await advance(page, "02:00");
  await expect(panel(page).getByRole("heading", { name: "3 H100s stopped" })).toBeVisible();
});

test("stop-failed (02.18): still running and billed; Retry stop works and skips the snapshot", async ({
  page,
}) => {
  await approve(page, "stop-failed");
  await advance(page, "04:30");
  await expect(
    panel(page).getByRole("heading", { name: "Couldn’t stop. Still running" }),
  ).toBeVisible();
  await expect(panel(page).getByRole("alert")).toContainText("STOP-504");
  await expect(page.getByText("Wasted right now · 3 idle GPUs")).toBeAttached();
  await panel(page).getByRole("button", { name: "Retry stop" }).click();
  await expect(panel(page).getByRole("heading", { name: "Stopping 3 idle H100s" })).toBeVisible();
  await advance(page, "02:00");
  await expect(panel(page).getByRole("heading", { name: "3 H100s stopped" })).toBeVisible();
  await expect(page.getByText("Wasted right now · 0 idle GPUs")).toBeAttached();
});

test("undo-failed (02.19): the restart fails, the snapshot is safe; Retry restart works", async ({
  page,
}) => {
  await approve(page, "undo-failed");
  await advance(page, "03:00");
  await panel(page).getByRole("button", { name: /^Undo/ }).click();
  await expect(panel(page).getByRole("heading", { name: "Restarting 3 H100s" })).toBeVisible();
  await expect(panel(page).getByRole("listitem").first()).toContainText(
    "Check the GPUs are still held for you",
  );
  await advance(page, "00:30");
  await expect(
    panel(page).getByRole("heading", { name: "Couldn’t restart. Your snapshot is safe" }),
  ).toBeVisible();
  await expect(panel(page)).toContainText("is still stopped and is not being billed");
  await expect(panel(page).getByRole("alert")).toContainText("CAP-503");
  await panel(page).getByRole("button", { name: "Retry restart" }).click();
  await expect(panel(page).getByRole("heading", { name: "Restarting 3 H100s" })).toBeVisible();
  await advance(page, "02:00");
  await expect(panel(page)).toContainText(/running again/i);
});
