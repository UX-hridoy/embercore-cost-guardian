/**
 * Activity export to CSV (decision 79, design/tasks/activity-export.md).
 * Export downloads exactly the current view. The download is captured with
 * Playwright's download event and the file is read as bytes, so the BOM,
 * line endings and quoting are checked as a spreadsheet would receive them.
 */
import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";

import { open, toasts } from "./support/app";

const HEADER = "Date,Time,Actor,Event,Message,Detail,Amount,Link";

/** Clicks Export and returns the file name and raw bytes of the download. */
async function exportFile(page: Page) {
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export" }).click();
  const download = await downloading;
  const filePath = await download.path();
  return { name: download.suggestedFilename(), bytes: fs.readFileSync(filePath) };
}

/** Splits a CSV body (after the BOM) into records, honouring quoted fields. */
function parseCsv(text: string): string[][] {
  const records: string[][] = [];
  let field = "";
  let record: string[] = [];
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      record.push(field);
      field = "";
    } else if (c === "\r" && text[i + 1] === "\n") {
      record.push(field);
      records.push(record);
      record = [];
      field = "";
      i += 1;
    } else field += c;
  }
  if (field || record.length) records.push([...record, field]);
  return records;
}

/** Loads every page of the log so the page shows all rows of the view. */
async function loadAllRows(page: Page): Promise<number> {
  const log = page.getByRole("region", { name: "Activity log" });
  await expect(log.getByRole("listitem").first()).toBeVisible();
  for (let i = 0; i < 20; i += 1) {
    const more = page.getByRole("button", { name: /Load older/ });
    if (!(await more.count())) break;
    await more.click();
    await page.clock.runFor(800);
  }
  return log.getByRole("listitem").count();
}

test("this month, all: name, BOM, CRLF, header, every row, quoting and absolute links", async ({
  page,
}) => {
  await open(page, "/activity?scenario=monday-morning&period=month");
  const shown = await loadAllRows(page);
  const { name, bytes } = await exportFile(page);

  expect(name).toBe("cost-guardian-activity-all-this-month.csv");
  // UTF-8 byte-order mark.
  expect([...bytes.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
  const text = bytes.subarray(3).toString("utf8");
  // CRLF only: every \n is preceded by \r, and no bare \r.
  expect(text.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
  expect(text.endsWith("\r\n")).toBe(true);
  expect(text.split("\r\n")[0]).toBe(HEADER);

  const records = parseCsv(text);
  const rows = records.slice(1);
  for (const row of rows) expect(row).toHaveLength(8);
  // The same number of rows as the page lists, and as the toast says.
  expect(rows).toHaveLength(shown);
  await expect(toasts(page)).toContainText(`Exported ${shown} activity rows`);

  // A field with a comma is quoted (the forecast row's "$7,962 of $10,000").
  expect(text).toMatch(/,"[^"]*\$7,962 of \$10,000[^"]*",/);
  // Every link is absolute and points at a finding.
  const origin = new URL(page.url()).origin;
  const links = rows.map((row) => row[7] ?? "").filter(Boolean);
  expect(links.length).toBeGreaterThan(0);
  for (const link of links) {
    expect(link.startsWith(`${origin}/cost-guardian?finding=`)).toBe(true);
    expect(() => new URL(link)).not.toThrow();
  }
  // Dates and times in the stated formats (UTC, 24-hour).
  for (const row of rows) {
    expect(row[0]).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(row[1]).toMatch(/^\d{2}:\d{2}$/);
  }
});

test("people, this month: file name and every Actor is an email", async ({ page }) => {
  await open(page, "/activity?scenario=monday-morning&who=people&period=month");
  const shown = await loadAllRows(page);
  const { name, bytes } = await exportFile(page);
  expect(name).toBe("cost-guardian-activity-people-this-month.csv");
  const rows = parseCsv(bytes.subarray(3).toString("utf8")).slice(1);
  expect(rows).toHaveLength(shown);
  expect(rows.length).toBeGreaterThan(0);
  for (const row of rows) expect(row[2]).toMatch(/^[^@\s]+@[^@\s]+\.[a-z]+$/);
});

test("system, this month (empty): Export is off and says why, on hover and keyboard focus", async ({
  page,
}) => {
  await open(page, "/activity?scenario=monday-morning&who=system&period=month");
  await expect(page.getByRole("button", { name: "Clear filters" })).toBeVisible();
  const exportControl = page.getByRole("button", { name: "Export" });
  await expect(exportControl).toHaveAttribute("aria-disabled", "true");

  // Clicking it downloads nothing.
  let downloaded = false;
  page.on("download", () => {
    downloaded = true;
  });
  await exportControl.click({ force: true });
  await page.clock.runFor(1000);
  expect(downloaded).toBe(false);

  // Keyboard focus shows the reason.
  await page.getByRole("combobox", { name: "Period" }).focus();
  await page.keyboard.press("Tab");
  await expect(exportControl).toBeFocused();
  await expect(page.getByRole("tooltip")).toHaveText("Nothing to export for this view.");

  // So does hovering.
  await page.keyboard.press("Escape");
  await page.mouse.move(0, 0);
  await exportControl.hover();
  await expect(page.getByRole("tooltip")).toHaveText("Nothing to export for this view.");
});

test("load-error: Export shows the error toast and downloads nothing", async ({ page }) => {
  await open(page, "/activity?scenario=load-error");
  const button = page.getByRole("button", { name: "Export" });
  await expect(button).toBeVisible();
  let downloaded = false;
  page.on("download", () => {
    downloaded = true;
  });
  await button.click();
  await expect(toasts(page)).toContainText("Couldn’t export the activity");
  await page.clock.runFor(1000);
  expect(downloaded).toBe(false);
});

test("Export by keyboard: Tab to it, Enter downloads, focus stays on the button", async ({
  page,
}) => {
  await open(page, "/activity?scenario=monday-morning&period=month");
  await expect(
    page.getByRole("region", { name: "Activity log" }).getByRole("listitem").first(),
  ).toBeVisible();
  await page.getByRole("combobox", { name: "Period" }).focus();
  await page.keyboard.press("Tab");
  const button = page.getByRole("button", { name: "Export" });
  await expect(button).toBeFocused();
  const downloading = page.waitForEvent("download");
  await page.keyboard.press("Enter");
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("cost-guardian-activity-all-this-month.csv");
  await expect(button).toBeFocused();
});
