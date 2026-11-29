/**
 * Budget (Figma 03.1 to 03.4, 06.1 Raise the budget; edge cases C4, C11):
 * approve the pause rule, turn it off and get a fresh proposal, the rule
 * running in budget-day, and the Raise budget dialog with its validation
 * and the finding closing.
 */
import { expect, test } from "@playwright/test";

import {
  BUDGET,
  advance,
  dashboardPath,
  dashboardReady,
  open,
  panel,
  tabCount,
} from "./support/app";

test("03.1 → 03.3: approve the pause rule; it waits and survives closing the panel", async ({
  page,
}) => {
  await open(page, dashboardPath("monday-morning", BUDGET));
  await expect(
    panel(page).getByRole("heading", { name: "Budget runs out Wednesday afternoon" }),
  ).toBeVisible();
  await expect(panel(page)).toContainText("Spend reaches $9,500, which is 95%");
  await expect(panel(page)).toContainText("Its last checkpoint, saved 12 min ago");
  await expect(panel(page)).toContainText("Work since that checkpoint");
  await panel(page).getByRole("button", { name: "Approve pause rule" }).click();
  await expect(panel(page).getByRole("heading", { name: "The pause rule is on" })).toBeVisible();
  await expect(panel(page)).toContainText("Approved by Sam at 08:04");

  await panel(page).getByRole("button", { name: "Done" }).click();
  await expect(panel(page)).toHaveCount(0);
  // The Spend card now says the rule is on.
  await expect(page.getByText("Pause rule on at $9,500.")).toBeVisible();
  await page.getByRole("link", { name: "View pause rule" }).click();
  await expect(panel(page).getByRole("heading", { name: "The pause rule is on" })).toBeVisible();

  // Client-side navigation: a full reload would restart the in-tab mock.
  await page.keyboard.press("Escape");
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Activity" })
    .click();
  await expect(page.getByRole("region", { name: "Activity log" })).toContainText(/Sam approved/);
});

test("03.3: Turn off rule proposes a fresh rule at once", async ({ page }) => {
  await open(page, dashboardPath("monday-morning", BUDGET));
  await panel(page).getByRole("button", { name: "Approve pause rule" }).click();
  await expect(panel(page).getByRole("heading", { name: "The pause rule is on" })).toBeVisible();
  await panel(page).getByRole("button", { name: "Turn off rule" }).click();
  // A confirmation, if any, starts on its safe choice; accept it.
  const confirm = page.getByRole("alertdialog");
  if (await confirm.count()) {
    await expect(confirm.getByRole("button", { name: "Cancel" })).toBeFocused();
    await confirm.getByRole("button", { name: /Turn off/ }).click();
  }
  await expect(panel(page).getByRole("button", { name: "Approve pause rule" })).toBeVisible();
  await expect(
    panel(page).getByRole("heading", { name: "Budget runs out Wednesday afternoon" }),
  ).toBeVisible();
  // The finding is still open: it still needs you.
  await page.keyboard.press("Escape");
  expect(await tabCount(page, /Needs you/)).toBe(2);
});

test("03.4 (budget-day): approving runs the pause at once; the job is paused after 4 min 10 s", async ({
  page,
}) => {
  await open(page, dashboardPath("budget-day", BUDGET));
  await panel(page).getByRole("button", { name: "Approve pause rule" }).click();
  await expect(
    panel(page).getByRole("heading", { name: "Pausing finetune-llama-70b" }),
  ).toBeVisible();
  const steps = panel(page).getByRole("listitem");
  await expect(steps.nth(0)).toContainText("Done");
  await expect(steps.nth(1)).toContainText("Running");
  await advance(page, "04:30");
  await expect(
    panel(page).getByRole("heading", { name: "finetune-llama-70b was paused" }),
  ).toBeVisible();
  await expect(panel(page)).toContainText("took 4 min 10 s");
  // Resume is offered but needs headroom first (agent-behavior.md, 3).
  await expect(panel(page).getByRole("button", { name: "Resume job" })).toBeDisabled();
  await expect(panel(page)).toContainText("Raise the budget or stop something else first.");
  // The dashboard behind follows: the H200s no longer bill.
  await page.keyboard.press("Escape");
  await expect(
    page.getByText("$15.28 per hour").or(page.getByText("$15.28")).first(),
  ).toBeVisible();
});

test("Raise the budget: validation, then $14,000 closes the finding (C11)", async ({ page }) => {
  await open(page, dashboardPath("monday-morning", BUDGET));
  await panel(page).getByRole("button", { name: "Raise budget" }).click();
  const dialog = page.getByRole("dialog", { name: "Raise the budget" });
  const input = dialog.getByRole("textbox", { name: "New monthly limit" });
  await expect(input).toBeFocused();

  await input.fill("9000");
  await dialog.getByRole("button", { name: /^Raise/ }).click();
  await expect(dialog.getByRole("alert")).toHaveText("Enter more than the current $10,000.");
  await expect(input).toHaveAttribute("aria-invalid", "true");

  await input.fill("not a number");
  await dialog.getByRole("button", { name: /^Raise/ }).click();
  await expect(dialog.getByRole("alert")).toBeVisible();

  await input.fill("14000");
  await expect(dialog).toContainText("Not this month. November ends around $13,230");
  await dialog.getByRole("button", { name: "Raise to $14,000" }).click();
  await expect(dialog).toHaveCount(0);

  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  await dashboardReady(page);
  await expect(page.getByRole("heading", { name: "On track for November" })).toBeVisible();
  await expect.poll(() => tabCount(page, /Needs you/)).toBe(1);
  expect(await tabCount(page, /Done/)).toBe(15);
  await expect(page.getByText("Budget used · 59%")).toBeVisible();
});

test("Raise budget from the dashboard's Spend card opens the same dialog", async ({ page }) => {
  await open(page, dashboardPath("over-budget"));
  await dashboardReady(page);
  await page.getByRole("button", { name: "Raise budget" }).click();
  await expect(page.getByRole("dialog", { name: "Raise the budget" })).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("button", { name: "Raise budget" })).toBeFocused();
});
