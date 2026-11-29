import { ApiError } from "../errors";
import { listScenarios } from "../scenarios";
import { SCENARIOS } from "./scenarios";
import type { UpcomingFinding } from "./state";
import { createTestApi } from "./testing";

/**
 * The Tech Lead's answers to the Phase 4a questions (plan/data-contract.md,
 * "New" and "Renamed"), as the mock now behaves.
 */
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const SCOPE = "project:llm-research";
const HERO_IDS = ["inst_7f3a", "inst_7f3b", "inst_7f3c"];

async function failure(call: Promise<unknown>): Promise<ApiError> {
  try {
    await call;
  } catch (error) {
    if (error instanceof ApiError) return error;
    throw error;
  }
  throw new Error("Expected the call to fail");
}

/** Approves the hero and moves the clock to its completion (2 min 48 s). */
async function stopped(scenario = "monday-morning") {
  const test = createTestApi(scenario);
  await test.api.approveAction("act_55");
  test.clock.set(test.state.startedAt + 168 * SECOND);
  return test;
}

describe("budget: spend by resource and money saved", () => {
  it("splits $8,240.00 into the build log's four figures, largest first", async () => {
    const { api } = createTestApi();
    const budget = await api.getBudget(SCOPE);
    expect(budget.spendByResource).toEqual([
      { resourceId: "clu_02", amount: 3049.17 },
      { resourceId: "clu_01", amount: 2665.93 },
      { resourceId: "clu_03", amount: 1656.79 },
      { resourceId: "inst_e5a1", amount: 868.11 },
    ]);
    expect(budget.savedThisPeriod).toBe(1240);
  });

  it("keeps the four figures adding up to the spend as the clock runs", async () => {
    const { api, clock } = createTestApi();
    clock.advance(47 * MINUTE + 13 * SECOND);
    const budget = await api.getBudget(SCOPE);
    const cents = budget.spendByResource.map((entry) => Math.round(entry.amount * 100));
    expect(cents.reduce((sum, value) => sum + value, 0)).toBe(Math.round(budget.spentToDate * 100));
    expect(budget.spentToDate).toBeGreaterThan(8240);
  });

  it("grows the money saved only once a stop completes, by its daily saving over time", async () => {
    const { api, clock, state } = createTestApi();
    await api.approveAction("act_55");
    clock.set(state.startedAt + 164 * SECOND); // the moment the machines stop
    expect((await api.getBudget(SCOPE)).savedThisPeriod).toBe(1240);
    clock.set(state.startedAt + 164 * SECOND + 60 * MINUTE);
    // One hour stopped: $214.88 ÷ 24 = $8.95.
    expect((await api.getBudget(SCOPE)).savedThisPeriod).toBe(1248.95);
  });

  it("gives the budget finding no confidence level, keeping its reason", async () => {
    const { api } = createTestApi();
    const { insight } = await api.getInsight("ins_20a");
    expect(insight).toMatchObject({
      confidence: null,
      confidenceReason: "Based on 4 clusters at $31.20/hour",
    });
  });
});

describe("combined readings", () => {
  it("carry CPU, GPU memory share and network in MB/s per machine", async () => {
    const { api } = createTestApi();
    const last = (await api.getResourceReadings("clu_02")).readings.at(-1);
    // 1.2 GB of 80 GB is 1.5%.
    expect(last).toMatchObject({
      gpuUtilization: 4,
      cpuUtilization: 2,
      vramUsedPercent: 1.5,
      networkMBps: 0.1,
    });
  });
});

describe("after a stop and after an undo", () => {
  it("resolves the finding as stopped", async () => {
    const { api } = await stopped();
    expect((await api.getInsight("ins_19c")).insight).toMatchObject({
      status: "resolved",
      resolvedReason: "stopped",
    });
  });

  it("goes undoing for 1 min 40 s, then undone, watched as just started, billing again", async () => {
    const { api, clock } = await stopped();
    clock.advance(4 * MINUTE);
    expect((await api.undoAction("act_55")).status).toBe("undoing");
    clock.advance(99 * SECOND);
    expect((await api.getAction("act_55")).status).toBe("undoing");
    expect((await api.getActivity())[0]?.kind).not.toBe("action-undone");
    clock.advance(SECOND);
    expect((await api.getAction("act_55")).status).toBe("undone");
    const { insight, action } = await api.getInsight("ins_19c");
    expect(insight).toMatchObject({ status: "watching", blockedBy: "just-started" });
    expect(action).toBeNull();
    expect((await api.getBudget(SCOPE)).burnRatePerHour).toBe(31.2);
    const [latest] = await api.getActivity();
    expect(latest).toMatchObject({
      kind: "action-undone",
      message: "Sam undid the stop: training-cluster-2 is running again",
    });
  });

  it("refuses an undo while the restart is under way", async () => {
    const { api, clock } = await stopped();
    await api.undoAction("act_55");
    clock.advance(10 * SECOND);
    expect((await failure(api.undoAction("act_55"))).kind).toBe("conflict");
  });
});

describe("the log's new kinds", () => {
  it("logs a busy re-check as action-cancelled, not action-failed", async () => {
    const { api, state, clock } = createTestApi();
    for (const id of HERO_IDS) state.instances.get(id)!.busyFrom = clock.now() + 2 * SECOND;
    await api.approveAction("act_55");
    clock.advance(10 * SECOND);
    expect((await api.getActivity())[0]).toMatchObject({
      kind: "action-cancelled",
      message: "It became busy 2 seconds ago. Nothing was changed.",
    });
    expect(await api.getActivity({ kinds: ["action-failed"] })).toEqual([]);
  });

  it("logs a withdrawn proposal as action-cancelled", async () => {
    const { api } = createTestApi();
    await api.cancelAction("act_55");
    expect((await api.getActivity())[0]).toMatchObject({
      kind: "action-cancelled",
      refs: { actionId: "act_55" },
    });
  });
});

describe("Guardian settings", () => {
  it("reads the Guardrails page's settings", async () => {
    const { api } = createTestApi();
    const settings = await api.getGuardianSettings();
    expect(settings).toMatchObject({
      paused: false,
      pausedBy: null,
      pausedAt: null,
      idleRule: { idleForHours: 2, muteDays: 7, staleAfterMinutes: 10 },
      // prod-inference, and staging-inference (stopped), as screen 04.1 lists them.
      protectedResourceIds: ["clu_01", "clu_04"],
    });
    expect(settings.autonomy.map((row) => [row.actionType, row.level])).toEqual([
      ["snapshot-and-stop", "ask-first"],
      ["graceful-stop-job", "ask-first"],
      ["delete-storage", "suggest-only"],
      ["notify", "automatic"],
    ]);
  });

  it("pauses and resumes, saying who and when, and logs it", async () => {
    const { api, clock } = createTestApi();
    const paused = await api.updateGuardianSettings({ paused: true });
    expect(paused).toMatchObject({
      paused: true,
      pausedBy: "sam@acme.ai",
      pausedAt: new Date(clock.now()).toISOString(),
    });
    expect((await api.getActivity())[0]?.message).toBe("Sam paused Guardian");
    expect((await api.updateGuardianSettings({ paused: false })).pausedBy).toBeNull();
  });

  it("refuses idle-rule values the screen does not offer", async () => {
    const { api } = createTestApi();
    const error = await failure(
      api.updateGuardianSettings({ idleRule: { idleForHours: 3 as unknown as 2 } }),
    );
    expect(error.kind).toBe("invalid-request");
  });

  it("protects a whole cluster by its id", async () => {
    const { api } = createTestApi();
    await api.setProtected("clu_02", true);
    expect((await api.getGuardianSettings()).protectedResourceIds).toEqual([
      "clu_02",
      "clu_01",
      "clu_04",
    ]);
    expect((await api.getInsight("ins_19c")).insight.blockedBy).toBe("protected");
  });
});

describe("pausing stops new findings, and nothing else", () => {
  /** A finding the agent will make two minutes after the start. */
  function upcoming(at: number): UpcomingFinding {
    const { state } = createTestApi();
    const record = state.insights.get("ins_19c")!;
    return {
      at,
      insight: { ...record, insight: { ...record.insight, id: "ins_new", proposedActionId: null } },
      action: null,
      events: [
        {
          actor: "guardian",
          kind: "insight-created",
          message: "New finding",
          refs: { insightId: "ins_new", actionId: null, resourceIds: [] },
        },
      ],
    };
  }

  it("makes a finding at its moment while Guardian runs", async () => {
    const { api, state, clock } = createTestApi();
    state.upcoming.push(upcoming(clock.now() + 2 * MINUTE));
    expect((await failure(api.getInsight("ins_new"))).kind).toBe("not-found");
    clock.advance(3 * MINUTE);
    expect((await api.getInsight("ins_new")).insight.detectedAt).toBe(
      new Date(state.startedAt + 2 * MINUTE).toISOString(),
    );
  });

  it("holds it while paused, keeps existing findings approvable, and makes it on resume", async () => {
    const { api, state, clock } = createTestApi("paused");
    state.upcoming.push(upcoming(clock.now() + 2 * MINUTE));
    clock.advance(3 * MINUTE);
    expect((await failure(api.getInsight("ins_new"))).kind).toBe("not-found");
    expect((await api.approveAction("act_55")).status).toBe("running");
    await api.updateGuardianSettings({ paused: false });
    expect((await api.getInsight("ins_new")).insight.detectedAt).toBe(
      new Date(clock.now()).toISOString(),
    );
  });
});

describe("Done findings", () => {
  it("seeds 14 done findings, 17 in all, matching 01.1's tabs", async () => {
    const { api } = createTestApi();
    const all = await api.getInsights();
    expect(all).toHaveLength(17);
    expect(await api.getInsights({ status: ["resolved", "muted", "dismissed"] })).toHaveLength(14);
  });

  it("has screen 01.9's five rows word for word", async () => {
    const { api } = createTestApi();
    const done = await api.getInsights({ status: ["resolved", "muted", "dismissed"] });
    const instances = await api.getInstances();
    const row = (id: string) => {
      const insight = done.find((entry) => entry.id === id)!;
      const name =
        insight.type === "budget-forecast"
          ? "llm-research"
          : instances.find((i) => i.id === insight.resourceIds[0])?.name;
      return [insight.headline, name, insight.confidence, insight.costSoFar, insight.savingsPerDay];
    };
    expect(row("ins_d01")).toEqual([
      "Stopped after a snapshot",
      "eval-runner-4",
      "high",
      37.4,
      41.8,
    ]);
    expect(row("ins_d02")).toEqual(["Stopped automatically", "batch-eval-2", "high", 18.9, 62.4]);
    expect(row("ins_d03")).toEqual(["Budget raised to $10,000", "llm-research", null, 0, 0]);
    expect(row("ins_d04").slice(0, 4)).toEqual([
      "Dismissed as busy",
      "sweep-runner-1",
      "medium",
      0,
    ]);
    expect(row("ins_d05").slice(0, 4)).toEqual([
      "Became busy on its own",
      "notebook-dev-3",
      "high",
      12.1,
    ]);
    const muted = done.find((entry) => entry.id === "ins_d04")!;
    expect(muted).toMatchObject({ status: "muted", mutedUntil: "2025-12-01T07:40:00.000Z" });
    expect(done.find((entry) => entry.id === "ins_d03")?.resolvedReason).toBe("budget-raised");
  });

  it("stops the Done machines, so they cost nothing now", async () => {
    const { api } = createTestApi();
    const stoppedNow = (await api.getInstances()).filter((i) => i.status === "stopped");
    expect(stoppedNow.map((i) => i.name)).toContain("eval-runner-4");
    expect((await api.getBudget(SCOPE)).burnRatePerHour).toBe(31.2);
  });

  it("keeps the automatic stop's action, approved by nobody, with its undo closed", async () => {
    const { api } = createTestApi();
    const { action } = await api.getInsight("ins_d02");
    expect(action).toMatchObject({ status: "completed", approvedBy: null });
    expect(Date.parse(action!.undoExpiresAt!)).toBeLessThan(Date.UTC(2025, 10, 24));
  });
});

describe("the scenario list", () => {
  it("lists every scenario with a kebab-case id", () => {
    expect(listScenarios().map((scenario) => scenario.id)).toEqual(SCENARIOS.map((s) => s.id));
    expect(listScenarios()).toHaveLength(26);
  });
});
