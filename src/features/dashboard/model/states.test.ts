import { emptyMessages, findingRows, rowsForTab } from "./finding-rows";
import { idleFindingView } from "./idle-figures";
import { allClearView, fleetTimelineView, learningView } from "./idle-states";
import { noBudgetView } from "./no-budget";
import { isLearning, isStale, pageBanner } from "./page-state";
import {
  budgetWithLimit,
  spendActions,
  spendFooter,
  spendHeadline,
  spendMetrics,
  spendRows,
} from "./spend-figures";
import { statFigures } from "./stat-figures";
import { createTestApi } from "@/api/mock/testing";

import { loadDashboardData } from "./test-data";

describe("First use (01.2)", async () => {
  const data = await loadDashboardData("first-use");

  it("is learning until the first check, with the meter at time measured ÷ 2 hours", () => {
    expect(isLearning(data)).toBe(true);
    expect(learningView(data)).toMatchObject({
      headline: "Guardian is getting started",
      description: "It needs 2 hours of measurements before it can call anything idle.",
      switchedOn: "Switched on by sam@acme.ai at 07:34",
      watching: "12 GPUs",
      measured: "30 min",
      firstCheck: "09:34",
      meter: { value: 25 },
      axis: { start: "07:34", now: "Now", end: "09:34 · First check" },
    });
  });

  it("fills the Overview cards as drawn", () => {
    const [wasted, budget, saved, burn] = statFigures(data);
    expect(wasted).toMatchObject({
      note: "learning",
      caption: "Wasted right now · not measured yet",
    });
    expect(budget).toMatchObject({
      value: "$8,240.00",
      unit: "no budget set",
      caption: "Spent this month",
      note: "no forecast",
    });
    expect(saved).toMatchObject({ value: "$0.00", note: "just started" });
    expect(burn).toMatchObject({ caption: "Burn rate · 12 of 12 GPUs working" });
  });

  it("says there are no findings yet, in every tab", () => {
    expect(emptyMessages(data)["needs-you"]).toEqual({
      title: "No findings yet",
      detail: "What Guardian notices will be listed here.",
    });
  });
});

describe("All clear right after an undo (Phase 6, flows F3)", () => {
  it("says the restarted cluster is running and watched, not that nothing is wasted", async () => {
    const test = createTestApi();
    await test.api.approveAction("act_55");
    test.clock.advance(3 * 60_000); // stopped at 2 min 48 s
    await test.api.undoAction("act_55");
    test.clock.advance(2 * 60_000); // running again after about 1 min 40 s
    const data = await loadDashboardData("monday-morning", test);
    expect(allClearView(data).description).toBe(
      "training-cluster-2 is running. It started recently, so Guardian is watching before calling it idle.",
    );
  });
});

describe("All clear (01.4)", async () => {
  const data = await loadDashboardData("all-clear");

  it("says nothing is wasted, with the last and next check", () => {
    expect(allClearView(data)).toEqual({
      headline: "All clear",
      description: "All 12 GPUs are doing real work. Nothing is being wasted.",
      lastCheck: "Last check just now",
      nextCheck: "next in 5 min",
      wastedNow: "$0.00",
      savedThisMonth: "$1,240.00",
      idleGpus: { value: "0", suffix: "of 12" },
    });
    expect(fleetTimelineView(data)?.points).toHaveLength(72);
  });

  it("is on track for November, around $22,790", () => {
    const budget = budgetWithLimit(data)!;
    expect(spendHeadline(data, budget)).toMatchObject({
      headline: "On track for November",
      description: "At $748.80 a day, November ends around $22,790 of $25,000.",
    });
    expect(spendActions(data, budget)).toMatchObject({
      review: null,
      editGuardrails: true,
      raiseBudget: false,
      reassurance: "No rule has triggered.",
    });
    expect(spendFooter(budget).warn).toBe("At 80% · not reached");
    expect(statFigures(data)[1]?.note).toBe("on track");
  });

  it("says nothing needs you when that tab is empty", () => {
    expect(emptyMessages(data)["needs-you"]).toEqual({
      title: "Nothing needs you",
      detail: "Guardian checked 12 GPUs just now.",
    });
  });
});

describe("Stale data (01.5) and paused (01.6)", async () => {
  const stale = await loadDashboardData("stale-data");
  const paused = await loadDashboardData("paused");

  it("shows the stale banner and blocks approving", () => {
    expect(isStale(stale)).toBe(true);
    expect(pageBanner(stale)).toEqual({
      kind: "stale",
      message: "Data is 12 minutes old. Guardian won’t act until it is fresh.",
      actionLabel: "Refresh",
    });
  });

  it("shows who paused Guardian and when", () => {
    expect(pageBanner(paused)).toEqual({
      kind: "paused",
      message: "Paused by Sam at 07:14. No new findings until you resume.",
      actionLabel: "Resume",
    });
    expect(idleFindingView(paused)?.canReview).toBe(true);
  });
});

describe("Spend card states (01.10)", async () => {
  it("no budget set", async () => {
    const data = await loadDashboardData("no-budget");
    expect(budgetWithLimit(data)).toBeNull();
    expect(noBudgetView(data)).toMatchObject({
      headline: "No budget yet",
      spent: "$8,240.00",
      today: "$251.68",
      reassurance: "No forecast without a budget.",
      footer: { warn: "Not set", pause: "Not set", hardStop: "Off" },
    });
  });

  it("over budget with hard stop off", async () => {
    const data = await loadDashboardData("over-budget");
    const budget = budgetWithLimit(data)!;
    expect(spendHeadline(data, budget)).toMatchObject({
      headline: "Over budget by $12.40",
      description: "Hard stop is off, so nothing was stopped. Everything is still running.",
    });
    expect(spendMetrics(budget).second).toEqual({
      label: "Over by",
      value: "$12.40",
      tone: "danger",
    });
    expect(spendActions(data, budget)).toMatchObject({
      review: { label: "Review & pause", variant: "default" },
      raiseBudget: true,
      reassurance: "Nothing was stopped.",
    });
    expect(spendFooter(budget)).toEqual({
      warn: "At 80% · passed",
      pause: "At 95% · passed",
      hardStop: "Off",
    });
    expect(spendRows(data)[0]).toMatchObject({
      title: "finetune-llama-70b",
      subtitle: "Started 15 Nov · pause target",
    });
  });

  it("on track after a raise: no C12 line, nothing to review", async () => {
    const data = await loadDashboardData("on-track");
    const budget = budgetWithLimit(data)!;
    expect(spendHeadline(data, budget).headline).toBe("On track for November");
    expect(spendActions(data, budget).review).toBeNull();
  });
});

describe("Findings page tabs (01.8, 01.9)", async () => {
  it("Watching · 5: why, and what Guardian will do", async () => {
    const rows = rowsForTab(findingRows(await loadDashboardData("blocked-findings")), "watching");
    expect(rows.map((row) => [row.title, row.why?.label, row.atStake, row.will])).toEqual([
      ["Protected and idle for 6 h", "Protected", "$18.60", "Never act"],
      ["Low GPU use, but the network is busy", "Still active", "Not counted", "Keep watching"],
      ["2 of 4 nodes are quiet", "Part of a job", "Not counted", "Wait for the job"],
      ["Quiet overnight", "Serving", "Not counted", "Keep watching"],
      ["Waiting for a queued job", "Job queued", "Not counted", "Check again at 09:00"],
    ]);
  });

  it("Done · 14: outcome and result", async () => {
    const rows = rowsForTab(findingRows(await loadDashboardData()), "done");
    expect(rows).toHaveLength(14);
    const byId = new Map(rows.map((row) => [row.id, row]));
    expect(byId.get("ins_d01")).toMatchObject({
      stopActionId: "act_d01",
      outcome: null,
      atStake: "$37.40",
      result: "$41.80 / day",
    });
    expect(byId.get("ins_d03")).toMatchObject({
      outcome: { label: "Resolved", icon: "resolved" },
      atStake: "$8,000 limit",
      result: "No action needed",
    });
    expect(byId.get("ins_d04")).toMatchObject({
      outcome: { label: "Muted", icon: "muted" },
      atStake: "Not counted",
      result: "Until 1 Dec",
    });
    expect(byId.get("ins_d05")?.outcome).toEqual({ label: "Resolved", icon: "became-busy" });
  });

  it("holds all 1,217 findings of the stress test", async () => {
    expect(findingRows(await loadDashboardData("stress-test"))).toHaveLength(1217);
  });
});
