/**
 * Live announcements (decisions 44, 47, 57): the header status announces
 * state changes only, never a ticking clock; the steps list announces step
 * changes; a toast's spoken text is one fixed sentence while its countdown
 * ticks silently.
 */
import { expect, test, type Page } from "@playwright/test";

import { advance, dashboardPath, open, panel } from "../../e2e/support/app";

/** Starts recording every text change inside live regions and status roles. */
async function recordAnnouncements(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { __qgLive: { at: number; region: string; text: string }[] };
    w.__qgLive = [];
    const isLive = (el: Element | null): Element | null =>
      el?.closest(
        '[aria-live]:not([aria-live="off"]),[role="status"],[role="alert"],[role="log"]',
      ) ?? null;
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        const target =
          m.target.nodeType === Node.TEXT_NODE ? m.target.parentElement : (m.target as Element);
        const region = isLive(target);
        if (!region || region.closest('[aria-hidden="true"]')) continue;
        w.__qgLive.push({
          at: Date.now(),
          region:
            region.getAttribute("data-slot") ??
            region.getAttribute("aria-label") ??
            region.tagName.toLowerCase(),
          text: (region.textContent ?? "").trim().slice(0, 120),
        });
      }
    });
    observer.observe(document.body, { subtree: true, childList: true, characterData: true });
  });
}

async function announcements(page: Page) {
  return page.evaluate(
    () =>
      (window as unknown as { __qgLive: { at: number; region: string; text: string }[] }).__qgLive,
  );
}

/** Distinct consecutive texts announced by one region. */
function changes(list: { region: string; text: string }[], region: string): string[] {
  const texts = list.filter((e) => e.region === region).map((e) => e.text);
  return texts.filter((t, i) => t !== texts[i - 1]);
}

test("header status: no announcement while time passes without a state change", async ({
  page,
}) => {
  await open(page, dashboardPath("monday-morning"));
  const status = page.locator('[data-slot="agent-status-announcement"]');
  await expect(status).toHaveText("Guardian is watching");
  await recordAnnouncements(page);
  for (let i = 0; i < 4; i += 1) await advance(page, "00:45");
  // The visible "Checked … ago" text ticked, but the spoken label did not change.
  expect(changes(await announcements(page), "agent-status-announcement")).toEqual([]);
  // Nothing else on the page talks every few seconds either.
  const list = await announcements(page);
  const chatty = Object.entries(
    list.reduce<Record<string, number>>(
      (acc, e) => ({ ...acc, [e.region]: (acc[e.region] ?? 0) + 1 }),
      {},
    ),
  ).filter(([, count]) => count > 4);
  expect(chatty).toEqual([]);
});

test("header status: the visible ticking time is not inside a live region", async ({ page }) => {
  await open(page, dashboardPath("monday-morning"));
  const visible = page.getByText(/Checked (just now|\d+ s ago|\d+ min ago)/).first();
  await expect(visible).toBeVisible();
  const insideLive = await visible.evaluate(
    (el) =>
      Boolean(el.closest('[aria-live]:not([aria-live="off"]),[role="status"]')) &&
      !el.closest('[aria-hidden="true"]'),
  );
  expect(insideLive).toBe(false);
});

test("header status: a state change is announced (paused → watching)", async ({ page }) => {
  await open(page, dashboardPath("paused"));
  const status = page.locator('[data-slot="agent-status-announcement"]');
  await expect(status).toHaveText("Guardian is paused");
  await recordAnnouncements(page);
  await page.getByRole("button", { name: "Resume" }).click();
  await expect(status).toHaveText("Guardian is watching");
  expect(changes(await announcements(page), "agent-status-announcement")).toContain(
    "Guardian is watching",
  );
});

test("steps list: a polite region that announces step changes, not every second", async ({
  page,
}) => {
  await open(page, dashboardPath("monday-morning", "ins_19c"));
  await panel(page).getByRole("button", { name: "Snapshot & stop" }).click();
  await expect(panel(page).getByRole("heading", { name: "Stopping 3 idle H100s" })).toBeVisible();
  const live = panel(page)
    .locator('[aria-live="polite"]')
    .filter({ hasText: "Re-check that it is still idle" });
  await expect(live).toHaveCount(1);
  await advance(page, 6000); // re-check done, snapshot running
  await recordAnnouncements(page);
  // 40 seconds inside the snapshot step: no step changes, so (almost) nothing to say.
  for (let i = 0; i < 4; i += 1) await advance(page, 10_000);
  const during = (await announcements(page)).filter((e) =>
    e.text.includes("Re-check that it is still idle"),
  );
  const distinct = during.map((e) => e.text).filter((t, i, all) => t !== all[i - 1]);
  expect(distinct.length).toBeLessThanOrEqual(1);
  // A step change is announced.
  await advance(page, "01:30");
  const after = (await announcements(page)).filter((e) =>
    e.text.includes("Re-check that it is still idle"),
  );
  expect(after.length).toBeGreaterThan(during.length);
});

test("toast: one fixed sentence for screen readers; the countdown is hidden from them", async ({
  page,
}) => {
  await open(page, dashboardPath("monday-morning", "ins_19c"));
  await panel(page).getByRole("button", { name: "Snapshot & stop" }).click();
  await expect(panel(page).getByRole("heading", { name: "Stopping 3 idle H100s" })).toBeVisible();
  await advance(page, "03:00");
  await panel(page).getByRole("button", { name: "Done" }).click();
  const toast = page
    .getByRole("region", { name: /Notifications/ })
    .getByRole("listitem")
    .first();
  await expect(toast).toBeVisible();
  const region = page.getByRole("region", { name: /Notifications/ });
  const politeness = await region.evaluate(
    (el) =>
      el.querySelector("[aria-live]")?.getAttribute("aria-live") ?? el.getAttribute("aria-live"),
  );
  expect(politeness).toBe("polite");
  // The ticking time inside the countdown is hidden from screen readers.
  const ticking = toast.locator('[data-slot="toast-countdown"] p').first();
  await expect(ticking).toHaveAttribute("aria-hidden", "true");
  const spokenBefore = await toast.evaluate((el) => {
    const clone = el.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    return clone.textContent?.trim();
  });
  await page.clock.runFor(3000);
  const spokenAfter = await toast.evaluate((el) => {
    const clone = el.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    return clone.textContent?.trim();
  });
  expect(spokenAfter).toBe(spokenBefore);
  expect(spokenBefore).toContain("Undo available for about 10 minutes.");
});

test("errors are announced: a failed snapshot's error is an alert", async ({ page }) => {
  await open(page, dashboardPath("snapshot-failure", "ins_19c"));
  await panel(page).getByRole("button", { name: "Snapshot & stop" }).click();
  await expect(panel(page).getByRole("heading", { name: "Stopping 3 idle H100s" })).toBeVisible();
  await advance(page, "01:00");
  await expect(panel(page).getByRole("alert")).toContainText("SNAP-409");
});
