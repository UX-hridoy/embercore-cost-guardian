/**
 * Shared helpers for the end-to-end tests. Every test opens the app at a
 * `?scenario=` address with Playwright's fake clock installed first, so the
 * mock backend's clock (demo start plus elapsed browser time) can be moved
 * forward in seconds instead of waiting minutes for real.
 */
import { expect, type Locator, type Page } from "@playwright/test";

/** Opens a page with the fake clock installed. Time flows normally until moved. */
export async function open(page: Page, path: string): Promise<void> {
  await page.clock.install();
  await page.goto(path);
}

/** The dashboard of a scenario, with an optional finding's panel open. */
export function dashboardPath(scenario: string, finding?: string): string {
  const query = new URLSearchParams({ scenario });
  if (finding) query.set("finding", finding);
  return `/cost-guardian?${query.toString()}`;
}

/**
 * Moves the app's clock forward and lets the polling catch up. `fastForward`
 * jumps (timers due in between fire once), then a few real-looking seconds
 * run so every one-second poll and countdown settles.
 */
export async function advance(page: Page, time: number | string): Promise<void> {
  await page.clock.fastForward(time);
  await page.clock.runFor(2500);
}

/** The review panel (a sheet with role dialog). */
export function panel(page: Page): Locator {
  return page.getByRole("dialog");
}

/** The toast region at the bottom right. */
export function toasts(page: Page): Locator {
  return page.getByRole("region", { name: /Notifications/ });
}

/** Waits for the dashboard's data to be on screen. */
export async function dashboardReady(page: Page): Promise<void> {
  await expect(page.getByRole("heading", { name: "Overview", level: 2 })).toBeVisible();
  await expect(page.getByRole("region", { name: "Guardian findings" })).toBeVisible();
}

/** True when the page has no sideways scroll at the current width. */
export async function hasNoSidewaysScroll(page: Page): Promise<boolean> {
  return page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  );
}

/** The "Needs you · N" style tab count, as a number. */
export async function tabCount(page: Page, label: RegExp): Promise<number> {
  const text = (await page.getByRole("tab", { name: label }).textContent()) ?? "";
  const match = text.match(/(\d[\d,]*)/);
  return match ? Number(match[1]?.replace(/,/g, "")) : 0;
}

/** The hero finding and its pause rule, by id. */
export const HERO = "ins_19c";
export const BUDGET = "ins_20a";
