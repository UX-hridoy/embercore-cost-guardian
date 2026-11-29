/**
 * Activity (Figma 05.1, 05.2) and the notifications popover (06.1): filters
 * in the address, the empty state, Load older, rows linking to their
 * finding.
 */
import { expect, test } from "@playwright/test";

import { HERO, advance, dashboardPath, open, panel } from "./support/app";

const log = (page: import("@playwright/test").Page) =>
  page.getByRole("region", { name: "Activity log" });

test("the who-tab and the period are written into the address", async ({ page }) => {
  await open(page, "/activity?scenario=monday-morning");
  await expect(log(page)).toBeVisible();
  await page.getByRole("tab", { name: "People" }).click();
  await expect(page).toHaveURL(/who=people/);
  await expect(log(page)).toContainText("Maya dismissed: actually busy");
  await expect(log(page)).not.toContainText("Guardian: Proposed stopping");

  await page.getByRole("combobox", { name: "Period" }).click();
  await page.getByRole("option", { name: "This month" }).click();
  await expect(page).toHaveURL(/period=month/);
  await expect(page).toHaveURL(/who=people/);

  // Back to All and Last 7 days: both are left out of the address.
  await page.getByRole("tab", { name: "All" }).click();
  await expect(page).not.toHaveURL(/who=/);
});

test("opening a filtered address shows that filter (05.2 empty state, Clear filters)", async ({
  page,
}) => {
  await open(page, "/activity?scenario=monday-morning&who=system&period=today");
  await expect(page.getByRole("tab", { name: "System" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("combobox", { name: "Period" })).toHaveText(/Today/);
  await expect(
    page.getByRole("heading", { name: "No activity from the system today" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page).not.toHaveURL(/who=|period=/);
  await expect(page.getByRole("tab", { name: "All" })).toHaveAttribute("aria-selected", "true");
  await expect(log(page).getByRole("listitem").first()).toBeVisible();
});

test("Load older shows the rows after the first 20", async ({ page }) => {
  // Monday has 17 rows this month; approving the hero adds five more.
  await open(page, dashboardPath("monday-morning", HERO));
  await panel(page).getByRole("button", { name: "Snapshot & stop" }).click();
  await expect(panel(page).getByRole("heading", { name: "Stopping 3 idle H100s" })).toBeVisible();
  await advance(page, "03:00");
  await expect(panel(page).getByRole("heading", { name: "3 H100s stopped" })).toBeVisible();
  await panel(page).getByRole("link", { name: "View in activity" }).click();
  await page.getByRole("combobox", { name: "Period" }).click();
  await page.getByRole("option", { name: "This month" }).click();
  const rows = log(page).getByRole("listitem");
  await expect(rows).toHaveCount(20);
  await page.getByRole("button", { name: /Load older/ }).click();
  await expect.poll(() => rows.count()).toBeGreaterThan(20);
  await expect(page.getByRole("button", { name: /Load older/ })).toHaveCount(0);
});

test("a row links to its finding, opening the review panel", async ({ page }) => {
  await open(page, "/activity?scenario=monday-morning");
  await log(page).getByRole("link", { name: "Guardian: Proposed stopping 3 idle H100s" }).click();
  await expect(page).toHaveURL(new RegExp(`/cost-guardian\\?.*finding=${HERO}`));
  await expect(panel(page).getByRole("heading", { name: "3 H100s look idle" })).toBeVisible();
});

test("a Done row links to its closed finding", async ({ page }) => {
  await open(page, "/activity?scenario=monday-morning");
  await log(page).getByRole("link", { name: "Maya dismissed: actually busy" }).click();
  await expect(panel(page)).toBeVisible();
  await expect(panel(page)).toContainText("sweep-runner-1");
});

test("Export is on when the view has rows (decision 79 replaces decision 76's 'off')", async ({
  page,
}) => {
  await open(page, "/activity?scenario=monday-morning");
  await expect(log(page).getByRole("listitem").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Export" })).toBeEnabled();
});

test.describe("notifications popover", () => {
  test("lists the newest three, and Mark all read clears the count", async ({ page }) => {
    await open(page, "/cost-guardian?scenario=monday-morning");
    const bell = page.getByRole("button", { name: /^Notifications, \d+ unread$/ });
    await expect(bell).toBeVisible();
    await bell.click();
    const popover = page.getByRole("dialog", { name: "Notifications" });
    await expect(
      popover.getByRole("list", { name: "Latest activity" }).getByRole("listitem"),
    ).toHaveCount(3);
    await popover.getByRole("button", { name: "Mark all read" }).click();
    await page.keyboard.press("Escape");
    await expect(popover).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Notifications" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Notifications" })).toBeFocused();
  });

  test("a notification opens its finding", async ({ page }) => {
    await open(page, "/guardrails?scenario=monday-morning");
    await page.getByRole("button", { name: /^Notifications/ }).click();
    await page
      .getByRole("dialog", { name: "Notifications" })
      .getByRole("link", { name: "Guardian: Proposed stopping 3 idle H100s" })
      .click();
    await expect(panel(page).getByRole("heading", { name: "3 H100s look idle" })).toBeVisible();
  });

  test("a new action shows up as unread", async ({ page }) => {
    await open(page, dashboardPath("monday-morning"));
    await expect(page.getByRole("link", { name: "Review & fix" })).toBeVisible();
    await page.getByRole("button", { name: /^Notifications/ }).click();
    await page.getByRole("button", { name: "Mark all read" }).click();
    await page.keyboard.press("Escape");
    await page.getByRole("link", { name: "Review & fix" }).click();
    await panel(page).getByRole("button", { name: "Snapshot & stop" }).click();
    await expect(panel(page).getByRole("heading", { name: "Stopping 3 idle H100s" })).toBeVisible();
    await advance(page, "03:00");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: /^Notifications, \d+ unread$/ })).toBeVisible();
  });
});
