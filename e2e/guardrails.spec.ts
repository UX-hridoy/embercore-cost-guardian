/**
 * Guardrails (Figma 04.1 to 04.3, 06.1; decision 76): the 04.2 error, Save
 * with the dashboard following without a reload, Discard, Undo in the
 * toast, the hard stop confirmation, Protect a resource, and leaving with
 * unsaved changes.
 */
import { expect, test, type Page } from "@playwright/test";

import { open, tabCount, toasts } from "./support/app";

const GUARDRAILS = "/guardrails?scenario=monday-morning";

const field = (page: Page, name: string) => page.getByRole("textbox", { name });
const save = (page: Page) => page.getByRole("button", { name: "Save changes" });
const discard = (page: Page) => page.getByRole("button", { name: "Discard" });
const nav = (page: Page, name: string) =>
  page.getByRole("navigation", { name: "Main" }).getByRole("link", { name });

test("Save and Discard are off until something changes", async ({ page }) => {
  await open(page, GUARDRAILS);
  await expect(save(page)).toBeDisabled();
  await expect(discard(page)).toBeDisabled();
});

test("04.2: an invalid threshold keeps Save off with its reason, and Show me focuses it", async ({
  page,
}) => {
  await open(page, GUARDRAILS);
  await field(page, "Monthly limit").fill("$14,000");
  await field(page, "Warn me").fill("120%");
  await field(page, "Warn me").blur();
  await expect(field(page, "Warn me")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("Must be below 95%.")).toBeVisible();
  await expect(save(page)).toBeDisabled();
  await expect(
    page.getByText("2 unsaved changes. One needs fixing before you can save."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Show me" }).click();
  await expect(field(page, "Warn me")).toBeFocused();
});

test("rejects a limit of $0 and a non-number", async ({ page }) => {
  await open(page, GUARDRAILS);
  for (const value of ["$0", "abc"]) {
    await field(page, "Monthly limit").fill(value);
    await field(page, "Monthly limit").blur();
    await expect(field(page, "Monthly limit")).toHaveAttribute("aria-invalid", "true");
    await expect(save(page)).toBeDisabled();
  }
});

test("04.3: Save shows the toast, and the dashboard follows without a reload", async ({ page }) => {
  await open(page, GUARDRAILS);
  await field(page, "Monthly limit").fill("$14,000");
  await field(page, "Monthly limit").blur();
  await expect(save(page)).toBeEnabled();
  await save(page).click();
  await expect(toasts(page).getByRole("listitem").first()).toBeVisible();
  await expect(toasts(page).getByRole("button", { name: "Undo" })).toBeVisible();
  await expect(save(page)).toBeDisabled();
  await expect(page.getByRole("region", { name: "Budget" })).toContainText("$14,000.00");

  await nav(page, "Cost Guardian").click();
  await expect(page.getByText("Budget used · 59%")).toBeVisible();
  await expect(page.getByRole("heading", { name: "On track for November" })).toBeVisible();
  // Raising the limit past the forecast closes Monday's budget finding (C11).
  await expect.poll(() => tabCount(page, /Needs you/)).toBe(1);
});

test("Undo in the save toast puts the previous values back", async ({ page }) => {
  await open(page, GUARDRAILS);
  await field(page, "Monthly limit").fill("$14,000");
  await field(page, "Monthly limit").blur();
  await save(page).click();
  await toasts(page).getByRole("button", { name: "Undo" }).click();
  await expect(field(page, "Monthly limit")).toHaveValue("$10,000");
  await expect(page.getByRole("region", { name: "Budget" })).toContainText("$10,000.00");
  await nav(page, "Cost Guardian").click();
  await expect(page.getByText("Budget used · 82%")).toBeVisible();
});

test("Discard throws the draft away", async ({ page }) => {
  await open(page, GUARDRAILS);
  await field(page, "Warn me").fill("70%");
  await field(page, "Warn me").blur();
  await expect(discard(page)).toBeEnabled();
  await discard(page).click();
  await expect(field(page, "Warn me")).toHaveValue("80%");
  await expect(save(page)).toBeDisabled();
});

test("hard stop asks first, starting on Cancel; Cancel leaves it off", async ({ page }) => {
  await open(page, GUARDRAILS);
  const toggle = page.getByRole("switch", { name: "Hard stop at 100%" });
  await toggle.click();
  const confirm = page.getByRole("alertdialog", { name: "Turn on hard stop?" });
  await expect(confirm.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(confirm).toHaveCount(0);
  await expect(toggle).not.toBeChecked();
  await expect(toggle).toBeFocused();

  await toggle.click();
  await confirm.getByRole("button", { name: "Turn on hard stop" }).click();
  await expect(toggle).toBeChecked();
  await expect(save(page)).toBeEnabled();
  await save(page).click();
  await expect(toasts(page).getByRole("button", { name: "Undo" })).toBeVisible();
  await nav(page, "Cost Guardian").click();
  const hardStop = page
    .locator("dt", { hasText: /^Hard stop$/ })
    .locator("xpath=following-sibling::dd[1]");
  await expect(hardStop).not.toHaveText("Off");
});

test("Protect a resource adds it to the list on Save and moves its finding to Watching", async ({
  page,
}) => {
  await open(page, GUARDRAILS);
  await page.getByRole("button", { name: "Protect a resource" }).click();
  const dialog = page.getByRole("dialog", { name: "Protect a resource" });
  await expect(dialog.getByRole("checkbox", { name: "prod-inference" })).toBeDisabled();
  await expect(dialog.getByRole("button", { name: "Protect" })).toBeDisabled();
  await dialog.getByRole("checkbox", { name: "training-cluster-2" }).check();
  await dialog.getByRole("button", { name: "Protect" }).click();
  await expect(dialog).toHaveCount(0);
  const list = page.getByRole("region", { name: "Protected resources" });
  await expect(list).toContainText("training-cluster-2");
  await save(page).click();
  await expect(toasts(page).getByRole("button", { name: "Undo" })).toBeVisible();

  await nav(page, "Cost Guardian").click();
  await expect.poll(() => tabCount(page, /Needs you/)).toBe(1);
  expect(await tabCount(page, /Watching/)).toBe(2);
  // The protected cluster offers no stop anywhere.
  await expect(page.getByRole("link", { name: "Review & fix" })).toHaveCount(0);
});

test("leaving with unsaved changes asks first; Keep editing stays, Discard changes leaves", async ({
  page,
}) => {
  await open(page, GUARDRAILS);
  await field(page, "Warn me").fill("70%");
  await field(page, "Warn me").blur();
  await nav(page, "Activity").click();
  const confirm = page.getByRole("alertdialog", { name: "Leave without saving?" });
  await expect(confirm).toBeVisible();
  await expect(confirm.getByRole("button", { name: "Keep editing" })).toBeFocused();
  await confirm.getByRole("button", { name: "Keep editing" }).click();
  await expect(page).toHaveURL(/\/guardrails/);
  await expect(field(page, "Warn me")).toHaveValue("70%");

  await nav(page, "Activity").click();
  await confirm.getByRole("button", { name: "Discard changes" }).click();
  await expect(page).toHaveURL(/\/activity/);
});

test("pausing Guardian from Guardrails shows the paused banner on the dashboard", async ({
  page,
}) => {
  await open(page, GUARDRAILS);
  await page.getByRole("switch", { name: "Pause Guardian" }).click();
  await save(page).click();
  await expect(page.getByRole("status").first()).toHaveText("Guardian is paused");
  await nav(page, "Cost Guardian").click();
  await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
});

test("Delete idle storage can only be Suggest", async ({ page }) => {
  await open(page, GUARDRAILS);
  const group = page.getByRole("radiogroup", { name: "Delete idle storage" });
  await expect(group.getByRole("radio", { name: "Suggest" })).toBeChecked();
  await expect(group.getByRole("radio", { name: "Ask first" })).toBeDisabled();
  await expect(group.getByRole("radio", { name: "Automatic" })).toBeDisabled();
});

test("leaving right after Save does not claim there are unsaved changes", async ({ page }) => {
  // Found in Phase 6: while the save is still being sent, a click on any
  // sidebar link opened "Leave without saving? 0 unsaved changes will be lost."
  await open(page, GUARDRAILS);
  await field(page, "Monthly limit").fill("$14,000");
  await field(page, "Monthly limit").blur();
  await save(page).click();
  await expect(save(page)).toBeDisabled();
  await nav(page, "Activity").click();
  await expect(page.getByRole("alertdialog", { name: "Leave without saving?" })).toHaveCount(0);
  await expect(page).toHaveURL(/\/activity/);
});
