import { findingRows } from "./finding-rows";
import { clusterRows, idleFindingView, idleFooter, idleTimelineView } from "./idle-figures";
import {
  budgetWithLimit,
  spendActions,
  spendChartView,
  spendFooter,
  spendHeadline,
  spendMetrics,
  spendRows,
} from "./spend-figures";
import { statFigures } from "./stat-figures";
import { loadDashboardData } from "./test-data";

describe("Monday morning (Figma 01.1)", async () => {
  const data = await loadDashboardData();
  const budget = budgetWithLimit(data)!;

  it("fills the four Overview cards from the data", () => {
    const [wasted, used, saved, burn] = statFigures(data);
    expect(wasted).toMatchObject({
      tone: "wasted",
      value: "$214.20",
      note: "+$8.97/hr",
      caption: "Wasted right now · 3 idle GPUs",
      meter: { value: 25, valueText: "3 of 12 GPUs idle" },
    });
    expect(used).toMatchObject({
      value: "$8,240.00",
      unit: "of $10,000",
      caption: "Budget used · 82%",
      note: "runs out Wed PM",
    });
    expect(saved).toMatchObject({
      value: "$1,240.00",
      caption: "Saved this month · 5 actions",
      note: "+18% vs October",
    });
    expect(saved?.meter).toBeUndefined();
    expect(burn).toMatchObject({
      value: "$31.20",
      unit: "per hour",
      caption: "Burn rate · 9 of 12 GPUs working",
      note: "12 GPUs · 4 clusters",
      meter: { value: 75 },
    });
  });

  it("pins the hero finding to Idle Watchdog", () => {
    expect(idleFindingView(data)).toMatchObject({
      insightId: "ins_19c",
      headline: "3 H100s look idle",
      description:
        "training-cluster-2 finished its job on Sunday at 08:10 and has done nothing since.",
      owner: { email: "maya@acme.ai", initial: "M" },
      region: "us-east",
      capacity: "on-demand",
      wastedSoFar: "$214.20",
      savesPerDay: "$214.88",
      confidence: { value: "High", suffix: "· 5 of 5 signals" },
      reassurance: "Restartable, snapshot first.",
      canReview: true,
    });
  });

  it("draws 48 hours of the hero's GPU use with the job-end marker", () => {
    const timeline = idleTimelineView(data)!;
    expect(timeline.points).toHaveLength(72);
    expect(timeline).toMatchObject({
      markerLabel: "Job ended · Sun 08:10",
      idleLabel: "Idle and billed · 24 h",
      startLabel: "Sat 08:00",
      endLabel: "Now",
      summary: "Busy until Sunday 08:10, idle for 24 h since.",
    });
  });

  it("lists clusters idle first, then by cost, and sums the footer", () => {
    const rows = clusterRows(data);
    expect(rows.map((row) => row.title)).toEqual([
      "training-cluster-2",
      "finetune-llama-70b",
      "prod-inference",
      "eval-runner",
    ]);
    expect(rows[0]).toMatchObject({
      subtitle: "3 × H100 · idle 24 h",
      cost: "$8.97/hr",
      tone: "wasted",
    });
    expect(rows[2]?.subtitle).toBe("4 × L40S · protected");
    expect(rows[3]?.subtitle).toMatch(/^1 × A100 · /);
    expect(idleFooter(data)).toEqual({
      watching: "12 GPUs · 4 clusters",
      idleNow: "3 GPUs",
      protected: "prod-inference",
    });
  });

  it("words the budget forecast and its figures", () => {
    expect(spendHeadline(data, budget)).toEqual({
      headline: "Budget runs out Wednesday afternoon",
      // Edge case C12: stopping the idle cluster would move the forecast to Thursday (01.10).
      description:
        "At the current $31.20 an hour. Stopping the idle cluster moves this to Thursday.",
      project: "llm-research",
      resets: "resets Dec 1",
      setBy: { label: "set by sam@acme.ai", initial: "S" },
    });
    expect(spendMetrics(budget)).toEqual({
      spent: "$8,240.00",
      second: { label: "Left of $10,000", value: "$1,760.00", tone: "neutral" },
      todayLabel: "Today · 2.2× pace",
      today: "$251.68",
    });
    expect(spendFooter(budget)).toEqual({
      warn: "At 80% · passed",
      pause: "At 95%",
      hardStop: "Off",
    });
    expect(spendActions(data, budget)).toEqual({
      review: { insightId: "ins_20a", label: "Review pause rule", variant: "outline" },
      raiseBudget: true,
      editGuardrails: false,
      reassurance: "Idle fix moves this to Thu.",
    });
  });

  it("draws the month: 23 past days, today and 6 forecast days", () => {
    const chart = spendChartView(data, budget);
    expect(chart.days.map((day) => day.kind).join(",")).toBe(
      [...Array(23).fill("past"), "today", ...Array(6).fill("forecast")].join(","),
    );
    expect(chart.pace?.label).toBe("Budget pace · $333.33 / day");
    expect(chart.axis.map((label) => label.label)).toEqual(["01", "08", "15", "22", "24", "30"]);
  });

  it("lists what drives spend, largest first", () => {
    expect(spendRows(data).map((row) => [row.title, row.subtitle, row.share, row.cost])).toEqual([
      ["training-cluster-2", "Idle since Sunday", "37%", "$3,049.17"],
      ["prod-inference", "Protected", "32%", "$2,665.93"],
      ["finetune-llama-70b", "Started Thursday · pause target", "20%", "$1,656.79"],
      ["eval-runner", "Steady", "11%", "$868.11"],
    ]);
  });

  it("orders findings Needs you, Watching, Done, money at stake first", () => {
    const rows = findingRows(data);
    expect(rows).toHaveLength(17);
    expect(rows.slice(0, 3).map((row) => [row.title, row.group, row.atStake, row.saves])).toEqual([
      ["3 H100s look idle", "needs-you", "$214.20", "up to $214.88 / day"],
      ["Budget runs out Wednesday", "needs-you", "$1,760.00 left", "Stays under $10,000"],
      ["Low GPU use, but the network is busy", "watching", "Not counted", "No action proposed"],
    ]);
    expect(rows[1]?.confidence).toEqual({ kind: "badge", label: "Forecast" });
    const raised = rows.find((row) => row.title === "Budget raised to $10,000");
    expect(raised).toMatchObject({ group: "done", saves: "No action needed" });
    expect(raised?.confidence).toEqual({ kind: "badge", label: "By Sam" });
    const stopped = rows.find((row) => row.id === "ins_d01");
    expect(stopped).toMatchObject({ atStake: "$37.40", saves: "$41.80 / day", canReview: false });
  });

  it("lists Done newest closed first (decision 72)", () => {
    const done = findingRows(data).filter((row) => row.group === "done");
    expect(done).toHaveLength(14);
    const closed = done.map((row) => row.closedAt ?? 0);
    expect(closed).toEqual([...closed].sort((a, b) => b - a));
    expect(done[0]?.title).toBe("Dismissed as busy");
  });
});

describe("All clear", async () => {
  const data = await loadDashboardData("all-clear");

  it("has no pinned finding and nothing idle", () => {
    expect(idleFindingView(data)).toBeNull();
    expect(idleTimelineView(data)).toBeNull();
    expect(statFigures(data)[0]).toMatchObject({ value: "$0.00", note: "+$0.00/hr" });
  });
});

describe("Pause rule on (Figma 03.3, on the dashboard)", async () => {
  const { createTestApi } = await import("@/api/mock/testing");
  const test = createTestApi();
  await test.api.approveAction("act_57");
  const data = await loadDashboardData("monday-morning", test);
  const budget = budgetWithLimit(data)!;

  it("says the rule is on, and the button opens it", () => {
    expect(spendActions(data, budget)).toMatchObject({
      review: { insightId: "ins_20a", label: "View pause rule", variant: "outline" },
      reassurance: "Pause rule on at $9,500.",
    });
  });
});
