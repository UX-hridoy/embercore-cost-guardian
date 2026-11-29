import { createTestApi } from "@/api/mock/testing";

import { apiFilter, filtersFromParams, filtersHref, periodStart } from "./filters";
import { emptyMessage, initialsOf, logDays, notificationTime } from "./log-view";
import { summaryView } from "./summary-view";

/** The Activity page's filters, rows and This month card (Figma 05.1, 05.2), from real data. */
const MINUTE = 60_000;
const MONDAY = Date.UTC(2025, 10, 24, 8, 4);

describe("filters in the address (05.1, 05.2)", () => {
  it("reads the tab and period, falling back to All and Last 7 days", () => {
    expect(filtersFromParams(new URLSearchParams("who=people&period=today"))).toEqual({
      who: "people",
      period: "today",
    });
    expect(filtersFromParams(new URLSearchParams("who=robots&period=year"))).toEqual({
      who: "all",
      period: "7d",
    });
  });

  it("writes new filters into the address, leaving the defaults out and keeping the scenario", () => {
    const current = new URLSearchParams("scenario=monday-morning&who=people");
    expect(filtersHref(current, { who: "system", period: "today" })).toBe(
      "?scenario=monday-morning&who=system&period=today",
    );
    expect(filtersHref(current, { who: "all", period: "7d" })).toBe("?scenario=monday-morning");
  });

  it("turns them into the API filter: who acted and since when, in whole days", () => {
    expect(new Date(periodStart("today", MONDAY)).toISOString()).toBe("2025-11-24T00:00:00.000Z");
    expect(new Date(periodStart("7d", MONDAY)).toISOString()).toBe("2025-11-18T00:00:00.000Z");
    expect(new Date(periodStart("month", MONDAY)).toISOString()).toBe("2025-11-01T00:00:00.000Z");
    expect(apiFilter({ who: "people", period: "today" }, MONDAY)).toEqual({
      actor: "people",
      since: "2025-11-24T00:00:00.000Z",
    });
    expect(apiFilter({ who: "all", period: "7d" }, MONDAY)).toEqual({
      since: "2025-11-18T00:00:00.000Z",
    });
  });
});

describe("the log's rows (05.1)", () => {
  it("groups Monday's log by day, Today first, each row in 05.1's words and figures", async () => {
    const { api, clock } = createTestApi();
    const days = logDays(await api.getActivity({ limit: 6 }), clock.now());
    expect(days.map((day) => day.label)).toEqual([
      "Today · Mon 24 Nov",
      "Sun 23 Nov",
      "Sat 22 Nov",
    ]);
    expect(days[0]?.items[0]).toMatchObject({
      time: "07:40",
      dateTime: "2025-11-24T07:40:00.000Z",
      actor: "person",
      initials: "MY",
      message: "Maya dismissed: actually busy",
      meta: "sweep-runner-1 · muted for 7 days",
      href: "/cost-guardian?finding=ins_d04",
    });
    expect(days[1]?.items[1]).toMatchObject({
      time: "10:10",
      actor: "guardian",
      message: "Proposed stopping 3 idle H100s",
      meta: "Idle 2 h · high confidence",
      amount: "$17.94 wasted",
    });
  });

  it("shows the hero's stop as 05.1 draws it, once approved", async () => {
    const { api, clock } = createTestApi();
    clock.advance(7.5 * MINUTE); // approved at 08:11:30
    await api.approveAction("act_55");
    clock.advance(4 * MINUTE);
    const [today] = logDays(await api.getActivity({ limit: 20 }), clock.now());
    expect(today?.items.map((item) => [item.time, item.message, item.amount ?? null])).toEqual([
      ["08:14", "Billing stopped for training-cluster-2", "−$8.97/hr"],
      ["08:14", "Stopped 3 H100s in training-cluster-2", null],
      ["08:13", "Snapshot of the 80 GB disk saved", "$0.40/day"],
      ["08:11", "Re-checked: still idle", null],
      ["08:11", "Sam approved: snapshot & stop", null],
      ["07:40", "Maya dismissed: actually busy", null],
    ]);
    expect(today?.items.find((item) => item.message.startsWith("Sam"))).toMatchObject({
      actor: "person",
      initials: "SM",
    });
  });

  it("gives every person two letters", () => {
    expect(["sam@acme.ai", "maya@acme.ai", "priya@acme.ai", "dev@acme.ai"].map(initialsOf)).toEqual(
      ["SM", "MY", "PR", "DV"],
    );
  });

  it("times a notification by the clock today and by the weekday before (06.1)", () => {
    expect(notificationTime("2025-11-24T07:40:00Z", MONDAY)).toBe("07:40");
    expect(notificationTime("2025-11-23T23:10:00Z", MONDAY)).toBe("Sun");
  });

  it("words the empty log by its filters (05.2)", () => {
    expect(emptyMessage({ who: "people", period: "today" })).toEqual({
      title: "No activity from people today",
      detail: "Nobody has approved, dismissed or changed anything yet.",
    });
    expect(emptyMessage({ who: "system", period: "today" })).toEqual({
      title: "No activity from the system today",
      detail: "Snapshots, restarts and billing changes will be listed here.",
    });
    expect(emptyMessage({ who: "guardian", period: "7d" })).toEqual({
      title: "No activity from Guardian in the last 7 days",
      detail: "What Guardian notices, proposes and does will be listed here.",
    });
    expect(emptyMessage({ who: "all", period: "month" }).title).toBe("No activity this month");
  });
});

describe("the This month card (05.1)", () => {
  it("shows Monday's savings by week and the counts, before and after the hero's stop", async () => {
    const { api, clock } = createTestApi();
    const before = summaryView(await api.getActivitySummary());
    expect(before).toMatchObject({
      month: "November",
      saved: "$1,240.00",
      actions: { value: "5", suffix: "· 3 approved, 2 automatic" },
      undone: "0",
    });
    expect(before.weeks.map((week) => `${week.short} · ${week.amount}`)).toEqual([
      "W1 · $180",
      "W2 · $310",
      "W3 · $290",
      "W4 · $460",
    ]);
    expect(before.weeks.map((week) => week.current)).toEqual([false, false, false, true]);
    expect(before.weeks[3]?.percent).toBe(100);
    expect(before.breakdown.map((row) => [row.label, row.value, row.amount])).toEqual([
      ["Stopped", "Idle clusters", "5"],
      ["Paused", "Jobs at the budget", "0"],
      ["Muted", "Dismissed as busy", "3"],
    ]);

    await api.approveAction("act_55");
    clock.advance(4 * MINUTE);
    const after = summaryView(await api.getActivitySummary());
    expect(after.actions).toEqual({ value: "6", suffix: "· 4 approved, 2 automatic" });
    expect(after.breakdown[0]?.amount).toBe("6");
  });
});
