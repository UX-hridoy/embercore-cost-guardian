/**
 * Findings page (Figma 01.8, 01.9): tabs in the address, the back button,
 * Done newest first, Watching reasons.
 */
import { expect, test } from "@playwright/test";

import { open } from "./support/app";

const findingsPath = (scenario: string, tab?: string) =>
  `/cost-guardian/findings?scenario=${scenario}${tab ? `&tab=${tab}` : ""}`;

/** The first cell (Finding) and second cell (Resource) of each body row. */
async function rows(page: import("@playwright/test").Page) {
  const table = page.getByRole("table", { name: /Guardian findings/ });
  const body = table.getByRole("rowgroup").nth(1).getByRole("row");
  const count = await body.count();
  const result: { finding: string; resource: string; cells: string[] }[] = [];
  for (let i = 0; i < count; i += 1) {
    const cells = await body.nth(i).getByRole("cell").allInnerTexts();
    result.push({ finding: cells[0] ?? "", resource: cells[1] ?? "", cells });
  }
  return result;
}

test("each tab writes itself into the address, and Back walks through them", async ({ page }) => {
  await open(page, findingsPath("monday-morning"));
  await expect(page.getByRole("tab", { name: "All findings" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await page.getByRole("tab", { name: /Watching/ }).click();
  await expect(page).toHaveURL(/tab=watching/);
  await page.getByRole("tab", { name: /Done/ }).click();
  await expect(page).toHaveURL(/tab=done/);
  await expect(page.getByRole("tab", { name: /Done/ })).toHaveAttribute("aria-selected", "true");

  await page.goBack();
  await expect(page).toHaveURL(/tab=watching/);
  await expect(page.getByRole("tab", { name: /Watching/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await page.goBack();
  await expect(page).not.toHaveURL(/tab=/);
  await expect(page.getByRole("tab", { name: "All findings" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
});

test("opening the address with a tab selects that tab", async ({ page }) => {
  await open(page, findingsPath("monday-morning", "needs-you"));
  await expect(page.getByRole("tab", { name: /Needs you/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );
});

test("Done lists the most recently closed first (01.9, decision 72)", async ({ page }) => {
  await open(page, findingsPath("monday-morning", "done"));
  await expect(page.getByRole("tab", { name: /Done · 14/ })).toBeVisible();
  // Order of closing, newest first, from Monday's activity log:
  // sweep-runner-1 Mon 07:40, eval-runner-4 Sat 11:15, notebook-dev-3 Sat 06:10,
  // batch-eval-2 Sat 02:09, tokenizer-job Fri 11:00, data-prep-2 Thu 15:00,
  // llama-eval-2 Thu 13:30.
  const resources = (await rows(page)).map((row) => row.resource);
  expect(resources.slice(0, 7)).toEqual([
    "sweep-runner-1",
    "eval-runner-4",
    "notebook-dev-3",
    "batch-eval-2",
    "tokenizer-job",
    "data-prep-2",
    "llama-eval-2",
  ]);
});

test("Watching gives each blocked finding its reason (01.8)", async ({ page }) => {
  await open(page, findingsPath("blocked-findings", "watching"));
  await expect(page.getByRole("tab", { name: "Watching · 5" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  const byResource = Object.fromEntries((await rows(page)).map((r) => [r.resource, r.cells]));
  expect(byResource["staging-inference"]?.join(" ")).toContain("Protected");
  expect(byResource["staging-inference"]?.join(" ")).toContain("Never act");
  expect(byResource["chat-endpoint"]?.join(" ")).toContain("Serving");
  expect(byResource["sweep-runner-2"]?.join(" ")).toContain("Job queued");
  expect(byResource["finetune-llama-70b"]?.join(" ")).toContain("Part of a job");
  expect(byResource["eval-runner"]?.join(" ")).toContain("Still active");
  // Nothing in Watching offers a Review (approve) button.
  await expect(
    page.getByRole("table", { name: /Guardian findings/ }).getByRole("link", { name: /^Review/ }),
  ).toHaveCount(0);
});

test("the dashboard's section heading links to the findings page with the same scenario", async ({
  page,
}) => {
  await open(page, "/cost-guardian?scenario=blocked-findings");
  await page.getByRole("link", { name: "Guardian findings" }).click();
  await expect(page).toHaveURL(/\/cost-guardian\/findings/);
  // The same scenario's data is still shown (the mock lives in the tab).
  await expect(page.getByRole("tab", { name: "Watching · 5" })).toBeVisible();
});
