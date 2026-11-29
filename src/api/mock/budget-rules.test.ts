import { createTestApi } from "./testing";

/**
 * Phase 5d: the budget rules "built with the screens" (contract section 9):
 * turning a rule off proposes a fresh one; raising the budget moves a
 * rule's trigger with the percentage and closes a finding whose forecast
 * no longer reaches the limit (edge case C11).
 */
const MINUTE = 60_000;
const SCOPE = "project:llm-research";

describe("turning the pause rule off (screen 03.3)", () => {
  it("keeps the finding open with a fresh proposal at the current pause point", async () => {
    const { api, clock } = createTestApi();
    await api.approveAction("act_57");
    clock.advance(MINUTE);
    await api.cancelAction("act_57");

    const { insight, action } = await api.getInsight("ins_20a");
    expect(insight.status).toBe("open");
    expect(insight.proposedActionId).not.toBe("act_57");
    expect(action).toMatchObject({
      type: "graceful-stop-job",
      status: "proposed",
      trigger: { atSpend: 9500 },
      targetResourceId: "clu_03",
      approvedBy: null,
    });
    expect(action?.steps[0]?.label).toBe("Tell you when spend reaches $9,500");

    // The fresh rule can be turned on again.
    const again = await api.approveAction(action?.id ?? "");
    expect(again.status).toBe("approved");
  });

  it("withdrawing a proposal that was never approved does not propose again", async () => {
    const { api } = createTestApi();
    await api.cancelAction("act_57");
    const { insight } = await api.getInsight("ins_20a");
    expect(insight.proposedActionId).toBe("act_57");
  });
});

describe("raising the budget (board 06.1, edge case C11)", () => {
  it("moves a waiting rule's trigger to 95% of the new limit", async () => {
    const { api } = createTestApi();
    await api.approveAction("act_57");
    // $11,000 is still reached this month, so the finding stays open.
    await api.updateBudget(SCOPE, { limit: 11_000 });
    const action = await api.getAction("act_57");
    expect(action.status).toBe("approved");
    expect(action.trigger).toEqual({ atSpend: 10_450 });
    expect(action.steps[0]?.label).toBe("Tell you when spend reaches $10,450");
    expect((await api.getInsight("ins_20a")).insight.status).toBe("open");
  });

  it("moves a proposal's trigger too", async () => {
    const { api } = createTestApi();
    await api.updateBudget(SCOPE, { limit: 11_000 });
    expect((await api.getAction("act_57")).trigger).toEqual({ atSpend: 10_450 });
  });

  it("closes the finding as budget-raised once the forecast no longer reaches the limit", async () => {
    const { api, clock } = createTestApi();
    clock.advance(MINUTE);
    const budget = await api.updateBudget(SCOPE, { limit: 14_000 });
    expect(budget.forecastLimitReachedAt).toBeNull();

    const { insight, action } = await api.getInsight("ins_20a");
    expect(insight).toMatchObject({
      status: "resolved",
      resolvedReason: "budget-raised",
      headline: "Budget raised to $14,000",
      limitBefore: 10_000,
      closedAt: new Date(clock.now()).toISOString(),
    });
    // Its proposal is withdrawn.
    expect(action?.status).toBe("cancelled");
    const log = await api.getActivity({ limit: 2 });
    expect(log.map((row) => row.message)).toEqual([
      "Resolved: budget raised to $14,000",
      "Sam raised the budget to $14,000",
    ]);
  });
});
