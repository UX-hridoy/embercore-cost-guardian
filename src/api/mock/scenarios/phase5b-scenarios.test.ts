import { currentTime, selectScenario } from "../..";
import { DEMO_START } from "../clock";
import { createTestApi } from "../testing";
import { STRESS_FINDING_COUNT, STRESS_LIMIT } from "./stress-test";

describe("fields added for the dashboard (contract: New)", () => {
  it("gives the previous period's saving for the Saved card's note", async () => {
    const { api } = createTestApi();
    const summary = await api.getActivitySummary();
    expect(summary.savedPreviousPeriod).toBe(1050.85);
    // +18% vs October
    expect(Math.round(((summary.saved - 1050.85) / 1050.85) * 100)).toBe(18);
  });

  it("names the budget action's pause target, and nothing for other actions", async () => {
    const { api } = createTestApi();
    expect((await api.getInsight("ins_20a")).action?.targetResourceId).toBe("clu_03");
    expect((await api.getInsight("ins_19c")).action?.targetResourceId).toBeNull();
  });

  it("remembers the limit before a budget raise on the Done finding", async () => {
    const { api } = createTestApi();
    const insights = await api.getInsights();
    expect(insights.find((insight) => insight.id === "ins_d03")?.limitBefore).toBe(8000);
    expect(insights.find((insight) => insight.id === "ins_19c")?.limitBefore).toBeNull();
    const onTrack = await createTestApi("on-track").api.getInsights();
    expect(onTrack.find((insight) => insight.id === "ins_20a")?.limitBefore).toBe(10_000);
  });

  it("tells the time on the mock's clock, starting at Monday 08:04", () => {
    selectScenario("monday-morning");
    expect(currentTime() - DEMO_START).toBeLessThan(1000);
  });
});

describe("first-use", () => {
  it("has no findings, no budget, nothing saved and no previous period", async () => {
    const { api } = createTestApi("first-use");
    expect(await api.getInsights()).toEqual([]);
    const budget = await api.getBudget("project:llm-research");
    expect(budget.limit).toBeNull();
    expect(budget.spentToDate).toBe(8240);
    const summary = await api.getActivitySummary();
    expect(summary).toMatchObject({ saved: 0, actionsTaken: 0, savedPreviousPeriod: null });
  });
});

describe("stress-test", () => {
  it("has 1,217 findings, 8 running clusters and six-figure spend", async () => {
    const { api } = createTestApi("stress-test");
    expect(await api.getInsights()).toHaveLength(STRESS_FINDING_COUNT);
    const running = (await api.getInstances()).filter((i) => i.status === "running");
    expect(new Set(running.map((i) => i.clusterId ?? i.id)).size).toBe(8);
    const budget = await api.getBudget("project:llm-research");
    expect(budget.limit).toBe(STRESS_LIMIT);
    expect(budget.spentToDate).toBeGreaterThan(100_000);
  });
});
