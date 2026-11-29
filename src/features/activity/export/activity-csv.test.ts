import type { ActivityEvent } from "@/api";
import { createTestApi } from "@/api/mock/testing";

import { apiFilter } from "../model/filters";
import {
  BYTE_ORDER_MARK,
  activityCsv,
  activityCsvCells,
  csvField,
  exportFileName,
  neutralizeFormula,
} from "./activity-csv";
import { EXPORT_PAGE_SIZE, collectActivity } from "./collect-activity";

/** The Activity CSV (decision 79): quoting, line endings, formula safety, columns and names. */
const ORIGIN = "https://guardian.example.com";

function event(overrides: Partial<ActivityEvent> = {}): ActivityEvent {
  return {
    id: "act_1",
    timestamp: "2025-11-24T08:14:00.000Z",
    actor: "guardian",
    kind: "action-completed",
    message: "Stopped 3 idle H100s",
    detail: "us-east · took 1 min 54 s",
    amount: { usd: 8.97, per: "hour", effect: "saves" },
    refs: { insightId: "ins_19c", actionId: "act_9", resourceIds: [] },
    ...overrides,
  };
}

describe("csvField (RFC 4180)", () => {
  it("leaves a plain field as it is", () => {
    expect(csvField("Stopped 3 idle H100s")).toBe("Stopped 3 idle H100s");
    expect(csvField("")).toBe("");
  });

  it("quotes a field with a comma, a quote or a line break, doubling quotes", () => {
    expect(csvField("a, b")).toBe('"a, b"');
    expect(csvField('Sam said "not now"')).toBe('"Sam said ""not now"""');
    expect(csvField("one\ntwo")).toBe('"one\ntwo"');
    expect(csvField("one\r\ntwo")).toBe('"one\r\ntwo"');
  });
});

describe("neutralizeFormula", () => {
  it("prefixes a cell a spreadsheet would run as a formula", () => {
    for (const text of ["=SUM(A1)", "+1", "-$12.00", "@cmd", "\tx", "\rx"]) {
      expect(neutralizeFormula(text)).toBe(`'${text}`);
    }
  });

  it("leaves the true minus sign and ordinary text alone", () => {
    expect(neutralizeFormula("−$8.97/hr")).toBe("−$8.97/hr");
    expect(neutralizeFormula("Guardian")).toBe("Guardian");
    expect(neutralizeFormula("a=b")).toBe("a=b");
    expect(neutralizeFormula("")).toBe("");
  });
});

describe("activityCsvCells", () => {
  it("writes the eight columns as the page shows them", () => {
    expect(activityCsvCells(event(), ORIGIN)).toEqual([
      "2025-11-24",
      "08:14",
      "Guardian",
      "action-completed",
      "Stopped 3 idle H100s",
      "us-east · took 1 min 54 s",
      "−$8.97/hr",
      "https://guardian.example.com/cost-guardian?finding=ins_19c",
    ]);
  });

  it("names a person by email and the system as System; empty fields stay empty", () => {
    const person = event({
      actor: "sam@acme.ai",
      detail: null,
      amount: null,
      refs: { insightId: null, actionId: null, resourceIds: [] },
    });
    expect(activityCsvCells(person, ORIGIN)).toEqual([
      "2025-11-24",
      "08:14",
      "sam@acme.ai",
      "action-completed",
      "Stopped 3 idle H100s",
      "",
      "",
      "",
    ]);
    expect(activityCsvCells(event({ actor: "system" }), ORIGIN)[2]).toBe("System");
  });

  it("writes waste and a new cost as the page does", () => {
    const wasted = event({ amount: { usd: 17.94, per: null, effect: "wasted" } });
    expect(activityCsvCells(wasted, ORIGIN)[6]).toBe("$17.94 wasted");
    const costs = event({ amount: { usd: 0.4, per: "day", effect: "costs" } });
    expect(activityCsvCells(costs, ORIGIN)[6]).toBe("$0.40/day");
  });
});

describe("activityCsv", () => {
  it("starts with the byte-order mark and the header, every line ending in CRLF", () => {
    const csv = activityCsv([event()], ORIGIN);
    expect(csv.startsWith(BYTE_ORDER_MARK)).toBe(true);
    const lines = csv.slice(1).split("\r\n");
    expect(lines[0]).toBe("Date,Time,Actor,Event,Message,Detail,Amount,Link");
    expect(lines[1]).toBe(
      "2025-11-24,08:14,Guardian,action-completed,Stopped 3 idle H100s,us-east · took 1 min 54 s,−$8.97/hr,https://guardian.example.com/cost-guardian?finding=ins_19c",
    );
    expect(lines[2]).toBe("");
    expect(csv.replaceAll("\r\n", "")).not.toMatch(/\n/);
  });

  it("is only the header when there are no rows", () => {
    expect(activityCsv([], ORIGIN)).toBe(
      `${BYTE_ORDER_MARK}Date,Time,Actor,Event,Message,Detail,Amount,Link\r\n`,
    );
  });

  it("neutralises before quoting, so a hostile message stays one safe cell", () => {
    const hostile = event({ message: '=HYPERLINK("http://x", "a")', detail: "-2+3" });
    const line = activityCsv([hostile], ORIGIN).slice(1).split("\r\n")[1];
    expect(line).toContain(`"'=HYPERLINK(""http://x"", ""a"")"`);
    expect(line).toContain(",'-2+3,");
  });

  it("neutralises an amount written with an ASCII hyphen, not the true minus", () => {
    // formatActivityAmount writes savings with U+2212; a negative cost comes out with "-".
    const negative = event({ amount: { usd: -12, per: null, effect: "costs" } });
    expect(activityCsv([negative], ORIGIN)).toContain(",'-$12.00,");
    expect(activityCsv([event()], ORIGIN)).toContain(",−$8.97/hr,");
  });
});

describe("exportFileName", () => {
  it("names the file after the tab and the period", () => {
    expect(exportFileName({ who: "system", period: "month" })).toBe(
      "cost-guardian-activity-system-this-month.csv",
    );
    expect(exportFileName({ who: "all", period: "7d" })).toBe(
      "cost-guardian-activity-all-last-7-days.csv",
    );
    expect(exportFileName({ who: "guardian", period: "today" })).toBe(
      "cost-guardian-activity-guardian-today.csv",
    );
    expect(exportFileName({ who: "people", period: "today" })).toBe(
      "cost-guardian-activity-people-today.csv",
    );
  });
});

describe("collectActivity", () => {
  it("reads every row of the view, not only the first page, newest first", async () => {
    const test = createTestApi("monday-morning");
    const filter = apiFilter({ who: "all", period: "month" }, test.clock.now());
    const all = await test.api.getActivity({ ...filter, limit: 500 });
    const collected = await collectActivity(test.api, filter);
    expect(collected.map((row) => row.id)).toEqual(all.map((row) => row.id));
    expect(collected.length).toBeGreaterThan(0);
  });

  it("pages with before until a page comes back short", async () => {
    const pages = [
      Array.from({ length: EXPORT_PAGE_SIZE }, (_, i) => event({ id: `act_a${i}` })),
      [event({ id: "act_b0" })],
    ];
    const getActivity = vi.fn(async () => pages.shift() ?? []);
    const rows = await collectActivity({ getActivity }, { actor: "system" });
    expect(rows).toHaveLength(EXPORT_PAGE_SIZE + 1);
    expect(getActivity).toHaveBeenNthCalledWith(1, { actor: "system", limit: EXPORT_PAGE_SIZE });
    expect(getActivity).toHaveBeenNthCalledWith(2, {
      actor: "system",
      limit: EXPORT_PAGE_SIZE,
      before: `act_a${EXPORT_PAGE_SIZE - 1}`,
    });
  });
});
