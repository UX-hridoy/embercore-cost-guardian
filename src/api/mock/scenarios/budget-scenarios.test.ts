import { ApiError } from "../../errors";
import { forecastDays, hasBudgetLimit, percentUsed, projectedSpendAtPeriodEnd } from "../../derive";
import { createTestApi, withLimit } from "../testing";
import { NOW } from "./timeline";

/** The Spend Guardrails states (edge cases C1, C2, C4, C5, C6). */

const SECOND = 1000;
const SCOPE = "project:llm-research";
const TARGET = ["inst_9b10", "inst_9b11", "inst_9b12", "inst_9b13"];

async function failure(call: Promise<unknown>): Promise<ApiError> {
  try {
    await call;
  } catch (error) {
    if (error instanceof ApiError) return error;
    throw error;
  }
  throw new Error("Expected the call to fail");
}

describe("budget-day (C4, screen 03.1's steps)", () => {
  it("is past 95% and proposes a graceful stop of finetune-llama-70b", async () => {
    const { api } = createTestApi("budget-day");
    const budget = withLimit(await api.getBudget(SCOPE));
    expect(budget.spentToDate).toBe(9577.23);
    expect(percentUsed(budget)).toBeGreaterThan(95);
    const { insight, action } = await api.getInsight("ins_20a");
    expect(insight).toMatchObject({ confidence: null, proposedActionId: "act_57", status: "open" });
    expect(action).toMatchObject({
      type: "graceful-stop-job",
      status: "proposed",
      lostOnStop: ["Work since that checkpoint"],
      savingsPerDay: 382.08,
    });
    expect(action?.steps.map((s) => s.label)).toEqual([
      "Tell you when spend reaches $9,500",
      "Send a stop signal and wait for the job to save",
      "Stop the 4 H200s",
      "Confirm billing has stopped and log the action",
    ]);
    const finetune = (await api.getInstances()).filter((i) => TARGET.includes(i.id));
    expect(finetune.every((i) => i.checkpointPath !== null)).toBe(true);
  });

  it("stops the job gracefully once approved: 4 min 10 s, then billing stops", async () => {
    const { api, clock } = createTestApi("budget-day");
    await api.approveAction("act_57");
    clock.advance(250 * SECOND);
    const action = await api.getAction("act_57");
    expect(action.status).toBe("completed");
    expect((await api.getBudget(SCOPE)).burnRatePerHour).toBe(15.28);
    expect((await api.getInsight("ins_20a")).insight.status).toBe("resolved");
    const resume = await failure(api.undoAction("act_57"));
    expect(resume.message).toBe(
      "Resuming would trigger the rule again. Raise the budget or stop something else first.",
    );
  });
});

describe("budget-day-no-checkpoint (C5, screen 03.2)", () => {
  it("still proposes, with no save point known", async () => {
    const { api } = createTestApi("budget-day-no-checkpoint");
    const { action } = await api.getInsight("ins_20a");
    expect(action?.lostOnStop).toEqual(["Work since the job’s own last save"]);
    const finetune = (await api.getInstances()).filter((i) => TARGET.includes(i.id));
    expect(finetune.every((i) => i.checkpointPath === null && i.lastCheckpointAt === null)).toBe(
      true,
    );
  });
});

describe("over-budget (C6, screen 01.10)", () => {
  it("is over by $12.40 with hard stop off, and nothing was stopped", async () => {
    const { api } = createTestApi("over-budget");
    const budget = withLimit(await api.getBudget(SCOPE));
    expect(budget.spentToDate).toBe(10_012.4);
    expect(budget.hardStopEnabled).toBe(false);
    expect(budget.burnRatePerHour).toBe(31.2);
    expect((await api.getInstances()).filter((i) => i.status === "running")).toHaveLength(12);
    expect((await api.getInsight("ins_20a")).action?.status).toBe("proposed");
  });
});

describe("on-track (C2)", () => {
  it("is under 80% of $14,000 and not forecast to reach it; the budget finding closed itself", async () => {
    const { api } = createTestApi("on-track");
    const budget = withLimit(await api.getBudget(SCOPE));
    expect(budget.limit).toBe(14_000);
    expect(Math.round(percentUsed(budget))).toBe(59);
    expect(budget.forecastLimitReachedAt).toBeNull();
    expect(Math.round(projectedSpendAtPeriodEnd(budget, NOW) / 10) * 10).toBe(13_230);
    expect((await api.getInsight("ins_20a")).insight).toMatchObject({
      status: "resolved",
      resolvedReason: "budget-raised",
    });
  });
});

describe("no-budget (C1)", () => {
  it("has no limit, so no pace, forecast or budget finding, but spend is filled", async () => {
    const { api } = createTestApi("no-budget");
    const budget = await api.getBudget(SCOPE);
    expect(budget).toMatchObject({
      limit: null,
      warnAtPercent: null,
      proposePauseAtPercent: null,
      forecastLimitReachedAt: null,
      spentToDate: 8240,
      burnRatePerHour: 31.2,
    });
    expect(budget.spendByResource).toHaveLength(4);
    expect(budget.dailySpend).toHaveLength(24);
    expect(hasBudgetLimit(budget)).toBe(false);
    expect(forecastDays(budget)).toEqual([]);
    const budgetFindings = await api.getInsights({ type: ["budget-forecast"] });
    expect(budgetFindings).toEqual([]);
    expect((await api.getInsight("ins_19c")).action?.status).toBe("proposed");
  });

  it("creates the budget when a limit is set, with the drawn thresholds; the forecast appears", async () => {
    const { api } = createTestApi("no-budget");
    const budget = withLimit(await api.updateBudget(SCOPE, { limit: 10_000 }));
    expect(budget).toMatchObject({ limit: 10_000, warnAtPercent: 80, proposePauseAtPercent: 95 });
    expect(budget.forecastLimitReachedAt).toBe("2025-11-26T16:30:00.000Z");
    expect(forecastDays(budget)).toHaveLength(6);
    expect((await api.getActivity())[0]?.message).toBe("Sam set a monthly budget of $10,000");
  });

  it("refuses thresholds before a limit", async () => {
    const { api } = createTestApi("no-budget");
    const error = await failure(api.updateBudget(SCOPE, { warnAtPercent: 70 }));
    expect(error).toMatchObject({ kind: "invalid-request", message: "Set a monthly limit first." });
  });
});
