/**
 * Activity export, formula safety (decision 79), tried through the API layer:
 * a hostile message is written into the mock's log, read back through the
 * real client (Zod-validated), and turned into the CSV the browser would
 * download. A spreadsheet must show it as text, never run it.
 *
 * Owner: Quality Gate. Runs with `npm run test`.
 */
import { createTestApi } from "@/api/mock/testing";
import { logEvent } from "@/api/mock/log";
import { activityCsv, neutralizeFormula } from "@/features/activity/export/activity-csv";
import { collectActivity } from "@/features/activity/export/collect-activity";

const ORIGIN = "https://app.example.com";

/** The CSV for the whole log after adding one row with this message and detail. */
async function csvWith(message: string, detail: string | null) {
  const t = createTestApi();
  logEvent(t.state, {
    at: t.clock.now(),
    actor: "guardian",
    kind: "setting-changed",
    message,
    detail,
    refs: { insightId: null, actionId: null, resourceIds: [] },
  });
  const events = await collectActivity(t.api, {});
  return activityCsv(events, ORIGIN);
}

describe("activity export: formula safety", () => {
  it.each([
    ['=HYPERLINK("https://evil.example","click")'],
    ["@SUM(1+1)*cmd|' /C calc'!A0"],
    ["+1+1"],
    ["-1+1"],
  ])("prefixes a message starting with a formula character: %s", async (message) => {
    const csv = await csvWith(message, null);
    const line = csv.split("\r\n").find((l) => l.includes(message.slice(1, 8)));
    expect(line).toBeDefined();
    // The cell starts with ' (it may be wrapped in quotes when it has a comma or quote).
    expect(line).toMatch(/,"?'[=@+-]/);
    expect(line).not.toMatch(/,"?[=@+-]/);
  });

  it("prefixes a detail line too", async () => {
    const csv = await csvWith("Ordinary message", "=1+1");
    expect(csv).toContain(",'=1+1,");
  });

  it("leaves the typographic minus (U+2212) alone and neutralises the ASCII hyphen", () => {
    expect(neutralizeFormula("−$8.97/hr")).toBe("−$8.97/hr");
    expect(neutralizeFormula("-$8.97/hr")).toBe("'-$8.97/hr");
  });

  it("does not prefix ordinary text", async () => {
    const csv = await csvWith("Sam raised the budget", null);
    expect(csv).toContain(",Sam raised the budget,");
  });
});
