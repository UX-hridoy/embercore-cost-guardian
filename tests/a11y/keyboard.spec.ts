/**
 * Keyboard-only runs of the main flows: review → approve → undo; the budget
 * rule; Guardrails edit and save. Checks focus order, focus moving into
 * panels and dialogs and coming back (also when the opener is gone or there
 * was none), visible focus on every stop, Escape, and that destructive
 * confirmations start on Cancel. No mouse is used in these tests.
 */
import { expect, test, type Page } from "@playwright/test";

import { advance, dashboardPath, dashboardReady, open, panel } from "../../e2e/support/app";

/** Waits until the dashboard's data and charts are on screen. */
async function dashboardLoaded(page: Page) {
  await dashboardReady(page);
  await expect(page.getByRole("link", { name: "Review & fix" })).toBeVisible();
  await page.clock.runFor(1500);
}

/** Waits until a deep-linked panel has loaded its content (not just its frame). */
async function panelLoaded(page: Page) {
  await expect(panel(page).getByRole("button", { name: "Snapshot & stop" })).toBeVisible();
  await page.clock.runFor(500);
}

/**
 * A short description of the focused element: role, name and tag.
 * Assertions read it with `expect.poll`, because dialogs and menus return
 * focus on a 0 ms timer that the fake clock can delay; a single read can
 * run before focus has moved.
 */
async function focused(page: Page): Promise<string> {
  return page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return "BODY";
    const labelledBy = (el.getAttribute("aria-labelledby") ?? "")
      .split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent ?? "")
      .join(" ")
      .trim();
    const labels = (el as HTMLInputElement).labels;
    const name =
      el.getAttribute("aria-label") ??
      (
        labelledBy ||
        (labels?.length ? (labels[0]?.textContent ?? "") : "") ||
        (el.textContent ?? "")
      )
        .trim()
        .replace(/\s+/g, " ")
        .slice(0, 50);
    return `${el.getAttribute("role") ?? el.tagName.toLowerCase()}:${name}`;
  });
}

/**
 * True when the focused element looks different focused than not: its
 * outline or box-shadow changes when it loses focus.
 */
async function focusIsVisible(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return false;
    const look = () => {
      const s = getComputedStyle(el);
      return `${s.outlineStyle}|${s.outlineWidth}|${s.outlineColor}|${s.boxShadow}|${s.borderColor}|${s.backgroundColor}`;
    };
    const withFocus = look();
    el.blur();
    const without = look();
    el.focus();
    return withFocus !== without;
  });
}

/** Presses Tab until the focused element matches, recording every stop. */
async function tabTo(page: Page, target: RegExp, max = 80, key = "Tab"): Promise<string[]> {
  const stops: string[] = [];
  for (let i = 0; i < max; i += 1) {
    await page.keyboard.press(key);
    const now = await focused(page);
    stops.push(now);
    if (target.test(now)) return stops;
  }
  throw new Error(`Never reached ${target} with ${key}. Stops: ${stops.join(" → ")}`);
}

/** Every stop on the way must show focus. Returns the stops that did not. */
async function tabToCheckingFocus(page: Page, target: RegExp, max = 80): Promise<string[]> {
  const invisible: string[] = [];
  for (let i = 0; i < max; i += 1) {
    await page.keyboard.press("Tab");
    const now = await focused(page);
    expect(now, `focus fell to the page body after ${i} Tabs`).not.toBe("BODY");
    if (!(await focusIsVisible(page))) invisible.push(now);
    if (target.test(now)) return invisible;
  }
  throw new Error(`Never reached ${target}`);
}

test("dashboard: Tab order runs sidebar → header → overview → Idle Watchdog → Spend → findings", async ({
  page,
}) => {
  await open(page, dashboardPath("monday-morning"));
  await dashboardLoaded(page);
  const stops = await tabTo(page, /Next page/, 160);
  const index = (pattern: RegExp) => stops.findIndex((s) => pattern.test(s));
  const order = [
    index(/Review findings/),
    index(/Cost Guardian/),
    index(/Toggle sidebar/),
    index(/View report/),
    index(/Review & fix/),
    index(/Review pause rule/),
    index(/All findings/),
  ];
  for (const i of order) expect(i, stops.join(" → ")).toBeGreaterThanOrEqual(0);
  expect(
    [...order].sort((a, b) => a - b),
    stops.join(" → "),
  ).toEqual(order);
});

test("dashboard: every Tab stop shows a visible focus indicator", async ({ page }) => {
  await open(page, dashboardPath("monday-morning"));
  await dashboardLoaded(page);
  const invisible = await tabToCheckingFocus(page, /Next page/, 160);
  expect(invisible).toEqual([]);
});

test("review → approve → undo by keyboard, with focus kept and returned", async ({ page }) => {
  await open(page, dashboardPath("monday-morning"));
  await dashboardLoaded(page);
  await tabTo(page, /Review & fix/);
  await page.keyboard.press("Enter");
  await expect(panel(page)).toBeVisible();
  // Focus starts on the panel's close button (02.1: a reflex Enter must not approve).
  await expect.poll(() => focused(page)).toMatch(/^button:Close/);
  expect(await focusIsVisible(page)).toBe(true);

  // Focus stays trapped in the panel: Tab from the last control wraps inside.
  const stops = await tabTo(page, /Snapshot & stop/, 60);
  for (const stop of stops) {
    const inside = await page.evaluate(() =>
      Boolean(document.activeElement?.closest('[role="dialog"]')),
    );
    expect(inside, `focus left the panel at ${stop}`).toBe(true);
  }
  await page.keyboard.press("Enter");
  await expect(panel(page).getByRole("heading", { name: "Stopping 3 idle H100s" })).toBeVisible();
  // The pressed button became "Snapshotting" (disabled): focus must not fall to the body.
  await page.clock.runFor(1500);
  await expect.poll(() => focused(page)).not.toBe("BODY");

  await advance(page, "03:00");
  await expect(panel(page).getByRole("heading", { name: "3 H100s stopped" })).toBeVisible();
  await expect.poll(() => focused(page)).not.toBe("BODY");
  await tabTo(page, /^button:Undo/, 30);
  await page.keyboard.press("Enter");
  await expect(panel(page).getByRole("heading", { name: "Restarting 3 H100s" })).toBeVisible();
  await page.clock.runFor(1500);
  await expect.poll(() => focused(page)).not.toBe("BODY");

  await advance(page, "02:00");
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  // The opener ("Review & fix") is gone now: focus goes to the heading of its section.
  await expect.poll(() => focused(page)).not.toBe("BODY");
  const where = await page.evaluate(
    () => document.activeElement?.closest("section")?.getAttribute("data-focus-home") ?? "",
  );
  expect(where).toBe("Idle Watchdog");
});

test("closing a panel opened from a link (no opener) puts focus somewhere useful", async ({
  page,
}) => {
  await open(page, dashboardPath("monday-morning", "ins_19c"));
  await panelLoaded(page);
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  await expect.poll(() => focused(page)).not.toBe("BODY");
});

test("closing the panel returns focus to the button that opened it", async ({ page }) => {
  await open(page, dashboardPath("monday-morning"));
  await dashboardLoaded(page);
  await tabTo(page, /Review: 3 H100s look idle/, 200);
  await page.keyboard.press("Enter");
  await expect(panel(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  await expect.poll(() => focused(page)).toMatch(/Review: 3 H100s look idle/);
});

test("stop without snapshot by keyboard: menu, confirmation starts on Cancel, Escape closes", async ({
  page,
}) => {
  await open(page, dashboardPath("monday-morning", "ins_19c"));
  await panelLoaded(page);
  await tabTo(page, /^button:More/, 40);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menu")).toBeVisible();
  // Arrow keys move through the menu items.
  for (let i = 0; i < 10; i += 1) {
    if (/Stop without snapshot/.test(await focused(page))) break;
    await page.keyboard.press("ArrowDown");
    await page.clock.runFor(100);
  }
  await expect.poll(() => focused(page)).toMatch(/Stop without snapshot/);
  await page.keyboard.press("Enter");
  const confirm = page.getByRole("alertdialog");
  await expect(confirm.getByRole("button", { name: "Cancel" })).toBeFocused();
  expect(await focusIsVisible(page)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(confirm).toHaveCount(0);
  await expect(panel(page)).toBeVisible();
  await expect.poll(() => focused(page)).toMatch(/^button:More/);
});

test("the panel body can be scrolled from the keyboard", async ({ page }) => {
  // A keyboard user must be able to reach the lower part of a long panel.
  await open(page, dashboardPath("monday-morning", "ins_19c"));
  await panelLoaded(page);
  const body = page.locator('[data-slot="sheet-body"]');
  await expect(body).toBeVisible();
  const overflows = await body.evaluate((el) => el.scrollHeight > el.clientHeight);
  test.skip(!overflows, "the panel does not overflow at this size");
  // Either the body itself is a Tab stop, or Tab reaches content inside it that scrolls it.
  const reachable = await body.evaluate(
    (el) =>
      el.tabIndex >= 0 ||
      Array.from(
        el.querySelectorAll<HTMLElement>("a,button,input,select,textarea,[tabindex]"),
      ).some((child) => child.tabIndex >= 0 && !child.hasAttribute("disabled")),
  );
  expect(reachable).toBe(true);
});

test("budget rule by keyboard: approve, then Escape returns focus to the Spend card", async ({
  page,
}) => {
  await open(page, dashboardPath("monday-morning"));
  await dashboardLoaded(page);
  await tabTo(page, /Review pause rule/);
  await page.keyboard.press("Enter");
  await expect(panel(page)).toBeVisible();
  await expect.poll(() => focused(page)).toMatch(/^button:Close/);
  await tabTo(page, /Approve pause rule/, 40);
  await page.keyboard.press("Enter");
  await expect(panel(page).getByRole("heading", { name: "The pause rule is on" })).toBeVisible();
  await page.clock.runFor(1000);
  await expect.poll(() => focused(page)).not.toBe("BODY");
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  // The opener became "View pause rule": focus lands there or on the section heading.
  const now = await focused(page);
  const section = await page.evaluate(
    () => document.activeElement?.closest("section")?.getAttribute("data-focus-home") ?? "",
  );
  expect(/View pause rule/.test(now) || section === "Spend Guardrails").toBe(true);
});

test("Raise the budget by keyboard: focus starts in the field, the error is announced, Escape returns", async ({
  page,
}) => {
  await open(page, dashboardPath("monday-morning"));
  await dashboardLoaded(page);
  await tabTo(page, /^button:Raise budget/);
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Raise the budget" });
  await expect(dialog.getByRole("textbox")).toBeFocused();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("9000");
  await page.keyboard.press("Enter");
  await expect(dialog.getByRole("alert")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect.poll(() => focused(page)).toMatch(/^button:Raise budget/);
});

test("Guardrails edit and save by keyboard", async ({ page }) => {
  await open(page, "/guardrails?scenario=monday-morning");
  await expect(page.getByRole("textbox", { name: "Monthly limit" })).toBeVisible();
  await tabTo(page, /Monthly limit/);
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("$14,000");
  await page.keyboard.press("Tab");
  await expect.poll(() => focused(page)).toMatch(/Warn me/);
  // Radio groups move with arrow keys; the hard stop switch toggles with Space.
  await tabTo(page, /Hard stop at 100%/, 10);
  await page.keyboard.press("Space");
  const confirm = page.getByRole("alertdialog", { name: "Turn on hard stop?" });
  await expect(confirm.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(confirm).toHaveCount(0);
  await expect.poll(() => focused(page)).toMatch(/Hard stop at 100%/);

  // Save sits above the form: go back to it with Shift+Tab.
  await tabTo(page, /Save changes/, 30, "Shift+Tab");
  expect(await focusIsVisible(page)).toBe(true);
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("region", { name: /Notifications/ }).getByRole("button", { name: "Undo" }),
  ).toBeVisible();
  // Save became disabled: focus must not fall to the body.
  await page.clock.runFor(1000);
  await expect.poll(() => focused(page)).not.toBe("BODY");
});

test("Guardrails: every Tab stop shows a visible focus indicator", async ({ page }) => {
  await open(page, "/guardrails?scenario=monday-morning");
  await expect(page.getByRole("textbox", { name: "Monthly limit" })).toBeVisible();
  const invisible = await tabToCheckingFocus(page, /Protect a resource/, 120);
  expect(invisible).toEqual([]);
});

test("Activity: tabs move with arrow keys and the filter lands in the address", async ({
  page,
}) => {
  await open(page, "/activity?scenario=monday-morning");
  await expect(page.getByRole("region", { name: "Activity log" })).toBeVisible();
  await tabTo(page, /^tab:All/);
  await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(/who=guardian/);
  await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(/who=people/);
  await expect.poll(() => focused(page)).toMatch(/^tab:People/);
});

test("Activity Export by keyboard: reachable after Period, visible focus, Enter downloads", async ({
  page,
}) => {
  await open(page, "/activity?scenario=monday-morning&period=month");
  await expect(page.getByRole("region", { name: "Activity log" })).toBeVisible();
  await tabTo(page, /^button:Export/, 40);
  expect(await focusIsVisible(page)).toBe(true);
  const downloading = page.waitForEvent("download");
  await page.keyboard.press("Enter");
  await downloading;
  await expect.poll(() => focused(page)).toMatch(/^button:Export/);
});

test("Activity Export when the view is empty: still a Tab stop, the reason shows on focus", async ({
  page,
}) => {
  await open(page, "/activity?scenario=monday-morning&who=system&period=month");
  await expect(page.getByRole("button", { name: "Clear filters" })).toBeVisible();
  await tabTo(page, /Export/, 40);
  expect(await focusIsVisible(page)).toBe(true);
  await expect(page.getByRole("tooltip")).toHaveText("Nothing to export for this view.");
});
