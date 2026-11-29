import {
  amountLeft,
  dailyPace,
  forecastDays,
  paceMultiple,
  percentUsed,
  todaySpend,
} from "../../derive";
import { createTestApi, withLimit } from "../testing";

/**
 * The Monday numbers must reproduce the build log's table to the cent
 * ("One consistent set of mock numbers", design/figma-component-plan.md).
 */
describe("monday-morning reproduces the build log", () => {
  it("has the budget figures", async () => {
    const { api } = createTestApi();
    const budget = withLimit(await api.getBudget("project:llm-research"));

    expect(budget.limit).toBe(10_000);
    expect(budget.spentToDate).toBe(8240);
    expect(percentUsed(budget)).toBeCloseTo(82.4, 5);
    expect(amountLeft(budget)).toBe(1760);
    expect(budget.burnRatePerHour).toBe(31.2);
    expect(dailyPace(budget).toFixed(2)).toBe("333.33");
    expect(paceMultiple(budget).toFixed(1)).toBe("2.2");
    expect(budget.warnAtPercent).toBe(80);
    expect(budget.proposePauseAtPercent).toBe(95);
    expect(budget.limit * (budget.proposePauseAtPercent / 100)).toBe(9500);
    // 56.4 hours at $31.20: Wednesday about 16:30.
    expect(budget.forecastLimitReachedAt).toBe("2025-11-26T16:30:00.000Z");
  });

  it("has 24 days of spend that add up to $8,240.00, today $251.68 and not complete", async () => {
    const { api } = createTestApi();
    const budget = withLimit(await api.getBudget("project:llm-research"));
    const cents = budget.dailySpend.map((day) => Math.round(day.amount * 100));

    expect(budget.dailySpend).toHaveLength(24);
    expect(cents.reduce((sum, value) => sum + value, 0)).toBe(824_000);
    expect(todaySpend(budget)).toEqual({ date: "2025-11-24", amount: 251.68, complete: false });
    expect(budget.dailySpend.slice(0, 23).every((day) => day.complete)).toBe(true);
    expect(budget.dailySpend[0]?.date).toBe("2025-11-01");
  });

  it("shapes the month like the over-pace chart: every day since the 13th above the pace", async () => {
    const { api } = createTestApi();
    const budget = withLimit(await api.getBudget("project:llm-research"));
    const pace = dailyPace(budget);
    const sinceThe13th = budget.dailySpend.slice(12, 23);
    expect(sinceThe13th.every((day) => day.amount > pace)).toBe(true);
  });

  it("derives 6 forecast days at $748.80, not stored", async () => {
    const { api } = createTestApi();
    const days = forecastDays(await api.getBudget("project:llm-research"));
    expect(days).toHaveLength(6);
    expect(days[0]).toEqual({ date: "2025-11-25", amount: 748.8 });
    expect(days.at(-1)?.date).toBe("2025-11-30");
  });

  it("keeps the per-resource spend of the table in its ledger", () => {
    const { state } = createTestApi();
    const ledger = state.budgets.get("project:llm-research")?.ledgerCents ?? {};
    expect(ledger).toEqual({
      clu_02: 304_917,
      clu_01: 266_593,
      clu_03: 165_679,
      inst_e5a1: 86_811,
    });
    expect(Object.values(ledger).reduce((sum, value) => sum + value, 0)).toBe(824_000);
    expect(state.budgets.get("project:llm-research")?.savedByWeekCents).toEqual([
      18_000, 31_000, 29_000, 46_000,
    ]);
  });

  it("has 12 running instances in 4 resources costing $31.20 an hour, prod-inference protected", async () => {
    const { api } = createTestApi();
    const all = await api.getInstances();
    const instances = all.filter((i) => i.status === "running");
    expect(instances).toHaveLength(12);
    // The Done findings' 12 machines and staging-inference's 2 are stopped and cost nothing now.
    expect(all.filter((i) => i.status === "stopped")).toHaveLength(14);
    const staging = all.filter((i) => i.name === "staging-inference");
    expect(staging).toHaveLength(2);
    expect(staging[0]).toMatchObject({
      gpuType: "A100-80GB",
      owner: "maya@acme.ai",
      workloadType: "serving",
      protected: true,
      status: "stopped",
    });
    const hourly = instances.reduce((sum, i) => sum + i.pricePerGpuHour * i.gpuCount, 0);
    expect(hourly.toFixed(2)).toBe("31.20");
    const byName = (name: string) => instances.filter((i) => i.name === name);
    expect(
      byName("training-cluster-2")
        .reduce((s, i) => s + i.pricePerGpuHour, 0)
        .toFixed(2),
    ).toBe("8.97");
    expect(
      byName("finetune-llama-70b")
        .reduce((s, i) => s + i.pricePerGpuHour, 0)
        .toFixed(2),
    ).toBe("15.92");
    expect(
      byName("prod-inference")
        .reduce((s, i) => s + i.pricePerGpuHour, 0)
        .toFixed(2),
    ).toBe("4.76");
    expect(
      byName("eval-runner")
        .reduce((s, i) => s + i.pricePerGpuHour, 0)
        .toFixed(2),
    ).toBe("1.55");
    expect(byName("prod-inference").every((i) => i.protected)).toBe(true);
  });

  it("has the hero finding with its figures and proposal", async () => {
    const { api } = createTestApi();
    const { insight, action } = await api.getInsight("ins_19c");
    expect(insight).toMatchObject({
      headline: "3 H100s look idle",
      status: "open",
      confidence: "high",
      costSoFar: 214.2,
      savingsPerDay: 214.88,
      idleSince: "2025-11-23T08:10:00.000Z",
      detectedAt: "2025-11-23T10:10:00.000Z",
      proposedActionId: "act_55",
      resourceIds: ["inst_7f3a", "inst_7f3b", "inst_7f3c"],
    });
    expect(action).toMatchObject({
      status: "proposed",
      savingsPerDay: 214.88,
      snapshotStoragePerDay: 0.4,
      snapshotSizeGb: 80,
    });
    // $214.88 = 3 × $2.99 × 24 h less $0.40 of snapshot storage.
    expect(Math.round((3 * 2.99 * 24 - 0.4) * 100) / 100).toBe(insight.savingsPerDay);
  });

  it("lists two findings that need you and one Guardian is watching", async () => {
    const { api } = createTestApi();
    expect((await api.getInsights({ status: ["open"] })).map((i) => i.id).sort()).toEqual([
      "ins_19c",
      "ins_20a",
    ]);
    expect((await api.getInsights({ status: ["watching"] })).map((i) => i.id)).toEqual(["ins_31e"]);
  });
});

describe("all-clear reproduces screen 01.4", () => {
  it("has $17,800.00 of $25,000 spent, 71%, 0.9× pace and ends near $22,790", async () => {
    const { api } = createTestApi("all-clear");
    const budget = withLimit(await api.getBudget("project:llm-research"));
    expect(budget.spentToDate).toBe(17_800);
    expect(Math.round(percentUsed(budget))).toBe(71);
    expect(paceMultiple(budget).toFixed(1)).toBe("0.9");
    expect(budget.forecastLimitReachedAt).toBeNull();
    const { projectedSpendAtPeriodEnd } = await import("../../derive");
    expect(
      Math.round(projectedSpendAtPeriodEnd(budget, Date.UTC(2025, 10, 24, 8, 4)) / 10) * 10,
    ).toBe(22_790);
    expect(await api.getInsights({ status: ["open"] })).toEqual([]);
  });
});
