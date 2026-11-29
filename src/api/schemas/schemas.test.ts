import { handle } from "../mock/server";
import { createFakeClock } from "../mock/clock";
import { SCENARIOS } from "../mock/scenarios";
import type { TransportRequest } from "../transport";
import {
  actionSchema,
  activityListSchema,
  activitySummarySchema,
  budgetSchema,
  guardianSettingsSchema,
  guardianStatusSchema,
  insightDetailSchema,
  insightListSchema,
  insightSchema,
  instanceListSchema,
  instanceMetricsSchema,
  resourceReadingsSchema,
  scenarioListSchema,
} from ".";

/** Reads one endpoint of a scenario's mock straight from the server. */
function read(state: ReturnType<(typeof SCENARIOS)[number]["build"]>, request: TransportRequest) {
  const response = handle(
    { ...state, failReads: false },
    createFakeClock(state.startedAt),
    request,
  );
  if (!response.ok) throw new Error(`${request.path} failed: ${JSON.stringify(response)}`);
  return JSON.parse(JSON.stringify(response.data)) as unknown;
}

/**
 * The drift guard: every scenario's data, from every read endpoint, must
 * match the contract's schemas. A mock that drifts from the contract fails here.
 */
describe.each(SCENARIOS.map((scenario) => [scenario.id, scenario] as const))(
  "scenario %s matches the contract",
  (_id, scenario) => {
    const state = scenario.build();

    it("instances, metrics and readings", () => {
      const instances = instanceListSchema.parse(
        read(state, { method: "GET", path: "/instances" }),
      );
      for (const instance of instances) {
        instanceMetricsSchema.parse(
          read(state, { method: "GET", path: `/instances/${instance.id}/metrics` }),
        );
        const resource = instance.clusterId ?? instance.id;
        resourceReadingsSchema.parse(
          read(state, { method: "GET", path: `/resources/${resource}/readings` }),
        );
      }
    });

    it("budget", () => {
      // getBudget always answers, with a null limit when no budget is set.
      budgetSchema.parse(read(state, { method: "GET", path: "/budgets/project%3Allm-research" }));
    });

    it("guardian settings and status", () => {
      guardianSettingsSchema.parse(read(state, { method: "GET", path: "/settings" }));
      guardianStatusSchema.parse(read(state, { method: "GET", path: "/status" }));
    });

    it("insights, their details and actions", () => {
      const insights = insightListSchema.parse(read(state, { method: "GET", path: "/insights" }));
      for (const insight of insights) {
        const detail = insightDetailSchema.parse(
          read(state, { method: "GET", path: `/insights/${insight.id}` }),
        );
        if (detail.action)
          actionSchema.parse(read(state, { method: "GET", path: `/actions/${detail.action.id}` }));
      }
    });

    it("activity and its summary", () => {
      activityListSchema.parse(read(state, { method: "GET", path: "/activity" }));
      activitySummarySchema.parse(read(state, { method: "GET", path: "/activity/summary" }));
    });
  },
);

describe("the schemas reject broken data", () => {
  const state = SCENARIOS[0]!.build();
  const detail = read(state, { method: "GET", path: "/insights/ins_19c" }) as { insight: unknown };
  const insight = insightSchema.parse(detail.insight);
  const budget = budgetSchema.parse(
    read(state, { method: "GET", path: "/budgets/project%3Allm-research" }),
  );

  it("rejects a confidence given as a percentage", () => {
    expect(insightSchema.safeParse({ ...insight, confidence: 94 }).success).toBe(false);
  });

  it("rejects a low-confidence finding that proposes an action", () => {
    expect(insightSchema.safeParse({ ...insight, confidence: "low" }).success).toBe(false);
  });

  it("rejects High confidence with limited signals", () => {
    expect(insightSchema.safeParse({ ...insight, limitedSignals: true }).success).toBe(false);
  });

  it("rejects stoppedOutside on a finding that was not stopped by someone else", () => {
    const stopped = {
      by: "priya@acme.ai",
      at: "2025-11-24T08:07:00Z",
      via: "instances-page",
      withSnapshot: true,
    };
    expect(insightSchema.safeParse({ ...insight, stoppedOutside: stopped }).success).toBe(false);
    const closed = {
      ...insight,
      status: "resolved",
      resolvedReason: "stopped-by-other",
      proposedActionId: null,
      closedAt: "2025-11-24T08:11:00Z",
      stoppedOutside: stopped,
    };
    expect(insightSchema.safeParse(closed).success).toBe(true);
    expect(
      insightSchema.safeParse({ ...closed, stoppedOutside: { ...stopped, via: "phone" } }).success,
    ).toBe(false);
  });

  it("rejects protectedBy on a machine that is not protected", () => {
    const [machine] = instanceListSchema.parse(read(state, { method: "GET", path: "/instances" }));
    expect(machine?.protected).toBe(false);
    expect(instanceListSchema.safeParse([{ ...machine, protectedBy: "sam@acme.ai" }]).success).toBe(
      false,
    );
  });

  it("rejects a negative amount and a missing field", () => {
    expect(budgetSchema.safeParse({ ...budget, spentToDate: -1 }).success).toBe(false);
    const withoutLimit: Partial<typeof budget> = { ...budget };
    delete withoutLimit.limit;
    expect(budgetSchema.safeParse(withoutLimit).success).toBe(false);
  });

  it("rejects an incomplete day that is not the last", () => {
    const days = budget.dailySpend.map((day, index) =>
      index === 0 ? { ...day, complete: false } : day,
    );
    expect(budgetSchema.safeParse({ ...budget, dailySpend: days }).success).toBe(false);
  });

  it("rejects an undo window that is not 10 minutes", () => {
    const action = actionSchema.parse(read(state, { method: "GET", path: "/actions/act_55" }));
    const broken = {
      ...action,
      executedAt: "2025-11-24T08:15:00Z",
      undoExpiresAt: "2025-11-24T08:30:00Z",
    };
    expect(actionSchema.safeParse(broken).success).toBe(false);
  });

  it("rejects an approved action without a trigger, and an attempt of 0", () => {
    const action = actionSchema.parse(read(state, { method: "GET", path: "/actions/act_55" }));
    expect(actionSchema.safeParse({ ...action, status: "approved" }).success).toBe(false);
    expect(actionSchema.safeParse({ ...action, attempt: 0 }).success).toBe(false);
    const rule = actionSchema.parse(read(state, { method: "GET", path: "/actions/act_57" }));
    expect(actionSchema.safeParse({ ...rule, status: "approved" }).success).toBe(true);
  });

  it("rejects thresholds or a forecast without a limit", () => {
    const unset = { ...budget, limit: null, warnAtPercent: null, proposePauseAtPercent: null };
    expect(budgetSchema.safeParse({ ...unset, forecastLimitReachedAt: null }).success).toBe(true);
    expect(budgetSchema.safeParse({ ...unset, warnAtPercent: 80 }).success).toBe(false);
    expect(
      budgetSchema.safeParse({ ...unset, forecastLimitReachedAt: "2025-11-26T16:30:00Z" }).success,
    ).toBe(false);
  });

  it("rejects a summary whose weeks or counts do not add up", () => {
    const summary = activitySummarySchema.parse(
      read(state, { method: "GET", path: "/activity/summary" }),
    );
    expect(activitySummarySchema.safeParse({ ...summary, saved: 1000 }).success).toBe(false);
    expect(activitySummarySchema.safeParse({ ...summary, approved: 4 }).success).toBe(false);
  });

  it("rejects a time that is not ISO", () => {
    expect(insightSchema.safeParse({ ...insight, detectedAt: "Sunday 10:10" }).success).toBe(false);
  });

  it("rejects a scenario id that is not kebab-case", () => {
    expect(
      scenarioListSchema.safeParse([{ id: "Monday Morning", name: "x", description: "x" }]).success,
    ).toBe(false);
  });
});
