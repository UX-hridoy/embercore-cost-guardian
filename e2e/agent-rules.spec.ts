/**
 * The agent's "must never" rules (plan/agent-behavior.md, section 6), tried
 * through the real UI. The same rules are tried against the API layer in
 * tests/agent-rules/agent-rules.test.ts, including the cases the UI cannot
 * reach (forged requests, rules that wait for days).
 */
import { expect, test } from "@playwright/test";

import { HERO, advance, dashboardPath, open, panel, tabCount } from "./support/app";

test("Must never touch a protected resource: its panel offers no stop (A17)", async ({ page }) => {
  await open(page, dashboardPath("blocked-findings", "ins_41a"));
  await expect(
    panel(page).getByRole("heading", { name: "Protected and idle for 6 h" }),
  ).toBeVisible();
  await expect(panel(page)).toContainText("Protected. Guardian will not act.");
  await expect(panel(page).getByRole("button", { name: /Snapshot & stop|Stop/ })).toHaveCount(0);
  await expect(panel(page).getByRole("button", { name: "More" })).toHaveCount(0);
});

test("Must never touch a protected resource: protecting it from the panel withdraws the stop", async ({
  page,
}) => {
  await open(page, dashboardPath("monday-morning", HERO));
  await panel(page).getByRole("button", { name: "More" }).click();
  await page.getByRole("menuitem", { name: "Mark as protected" }).click();
  // The panel closes (or, if it stays, offers no stop).
  await expect(panel(page).getByRole("button", { name: "Snapshot & stop" })).toHaveCount(0);
  await expect.poll(() => tabCount(page, /Needs you/)).toBe(1);
  await expect(page.getByRole("link", { name: "Review & fix" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Review & fix" })).toHaveCount(0);
});

test("Must never act on a serving workload: no stop for a serving endpoint (A5)", async ({
  page,
}) => {
  await open(page, dashboardPath("blocked-findings", "ins_42b"));
  await expect(panel(page)).toContainText("Serving endpoint. Low traffic is normal.");
  await expect(panel(page).getByRole("button", { name: /Snapshot & stop/ })).toHaveCount(0);
});

test("Must never propose a stop for reserved capacity (B13)", async ({ page }) => {
  await open(page, dashboardPath("reserved-and-spot", "ins_51r"));
  await expect(
    panel(page).getByRole("heading", { name: "3 reserved H100s are unused" }),
  ).toBeVisible();
  await expect(panel(page)).toContainText("stopping it saves nothing");
  await expect(panel(page).getByRole("button", { name: /Snapshot & stop/ })).toHaveCount(0);
  // No dollar saving is claimed for it.
  await expect(panel(page)).not.toContainText(/up to \$[\d,.]+\/day/);
});

test("Must never act on stale data: the stop is disabled with the reason (A12)", async ({
  page,
}) => {
  await open(page, dashboardPath("stale-data", HERO));
  await expect(panel(page).getByRole("button", { name: "Snapshot & stop" })).toBeDisabled();
  await expect(panel(page)).toContainText(
    /Data is 1\d minutes old. Guardian won’t act until it is fresh./,
  );
});

test("Must never act on stale data: Stop without snapshot is refused too", async ({ page }) => {
  await open(page, dashboardPath("stale-data", HERO));
  await panel(page).getByRole("button", { name: "More" }).click();
  const item = page.getByRole("menuitem", { name: "Stop without snapshot…" });
  if (await item.isDisabled()) {
    await expect(item).toBeDisabled();
    return;
  }
  await item.click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Stop without snapshot" })
    .click();
  // The backend refuses; the panel must say so and nothing may stop.
  await expect(page.getByText(/minutes old/).first()).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(page.getByText("Wasted right now · 3 idle GPUs")).toBeVisible();
});

test("Must never act without the re-check: a cluster that wakes during review is left alone (B1)", async ({
  page,
}) => {
  await open(page, dashboardPath("raced", HERO));
  await panel(page).getByRole("button", { name: "Snapshot & stop" }).click();
  await expect(panel(page).getByRole("heading", { name: "Stopping 3 idle H100s" })).toBeVisible();
  await advance(page, 6000);
  await expect(panel(page)).toContainText("Nothing was changed.");
  await expect(
    panel(page).getByRole("listitem").filter({ hasText: "Take a snapshot" }),
  ).toContainText("Not started");
});

test("Must never undo after the 10-minute window", async ({ page }) => {
  await open(page, dashboardPath("monday-morning", HERO));
  await panel(page).getByRole("button", { name: "Snapshot & stop" }).click();
  await expect(panel(page).getByRole("heading", { name: "Stopping 3 idle H100s" })).toBeVisible();
  await advance(page, "03:00");
  const undo = panel(page).getByRole("button", { name: /^Undo/ });
  await expect(undo).toBeVisible();
  await advance(page, "10:00");
  await expect(undo).toHaveCount(0);
});

test("Must never act on low confidence: no stop offered (A3)", async ({ page }) => {
  await open(page, dashboardPath("busy-gpu", "ins_31e"));
  await expect(panel(page)).toContainText("Guardian never proposes a stop on low confidence.");
  await expect(panel(page).getByRole("button", { name: /Snapshot & stop/ })).toHaveCount(0);
});

test("Must never delete storage automatically: Guardrails cannot set it", async ({ page }) => {
  await open(page, "/guardrails?scenario=monday-morning");
  const group = page.getByRole("radiogroup", { name: "Delete idle storage" });
  await expect(group.getByRole("radio", { name: "Automatic" })).toBeDisabled();
  await expect(group.getByRole("radio", { name: "Ask first" })).toBeDisabled();
});

test("Must never stop anything at 100% with hard stop off (C6)", async ({ page }) => {
  await open(page, dashboardPath("over-budget"));
  await expect(page.getByRole("heading", { name: "Over budget by $12.40" })).toBeVisible();
  await expect(
    page.getByText("Hard stop is off, so nothing was stopped. Everything is still running."),
  ).toBeVisible();
  const before = await page.getByText(/Burn rate · \d+ of \d+ GPUs working/).textContent();
  await advance(page, "02:00:00");
  await expect(page.getByText(/Burn rate · \d+ of \d+ GPUs working/)).toHaveText(before ?? "");
});

test("Must never say 'will' for a saving: every saving says 'up to'", async ({ page }) => {
  await open(page, dashboardPath("monday-morning"));
  const cells = page.getByRole("cell", { name: /\$[\d,.]+ \/ day/ });
  const count = await cells.count();
  for (let i = 0; i < count; i += 1) {
    const text = (await cells.nth(i).textContent()) ?? "";
    const row = cells.nth(i).locator("xpath=ancestor::*[@role='row' or self::tr][1]");
    const status = (await row.textContent()) ?? "";
    // Open proposals must say "up to"; Done rows report what was saved.
    if (/Needs you/.test(status)) expect(text).toMatch(/up to/);
  }
  await expect(page.getByText(/will save/i)).toHaveCount(0);
});
