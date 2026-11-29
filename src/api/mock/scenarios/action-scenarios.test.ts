import { createTestApi } from "../testing";

/** How each failure and automatic scenario unfolds after approval. */

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const SCOPE = "project:llm-research";
const HERO_IDS = ["inst_7f3a", "inst_7f3b", "inst_7f3c"];

const heroStatuses = async (api: ReturnType<typeof createTestApi>["api"]) =>
  (await api.getInstances()).filter((i) => HERO_IDS.includes(i.id)).map((i) => i.status);

describe("raced (B1, screen 02.14)", () => {
  it("cancels at the re-check: busy 40 seconds ago, nothing changed", async () => {
    const { api, clock } = createTestApi("raced");
    clock.advance(90 * SECOND); // however long the review takes
    await api.approveAction("act_55");
    clock.advance(10 * SECOND);
    const action = await api.getAction("act_55");
    expect(action).toMatchObject({
      status: "cancelled",
      error: "It became busy 40 seconds ago. Nothing was changed.",
    });
    expect(action.steps.map((s) => s.status)).toEqual([
      "cancelled",
      "pending",
      "pending",
      "pending",
    ]);
    expect(await heroStatuses(api)).toEqual(["running", "running", "running"]);
    expect((await api.getBudget(SCOPE)).burnRatePerHour).toBe(31.2);
    expect((await api.getInsight("ins_19c")).insight).toMatchObject({
      status: "resolved",
      resolvedReason: "became-busy",
    });
    expect((await api.getActivity())[0]?.kind).toBe("action-cancelled");
  });

  it("shows the new job in the readings: 86% GPU", async () => {
    const { api, clock } = createTestApi("raced");
    await api.approveAction("act_55");
    clock.advance(120 * MINUTE);
    const last = (await api.getResourceReadings("clu_02")).readings.at(-1);
    expect(last?.gpuUtilization).toBeGreaterThanOrEqual(83);
  });

  it("says who started the new job, and when (5d: 02.14's 'What changed')", async () => {
    const { api, clock } = createTestApi("raced");
    await api.approveAction("act_55");
    clock.advance(10 * SECOND);
    const reading = (await api.getInstanceMetrics("inst_7f3a", { hours: 1 })).readings.at(-1);
    expect(reading).toMatchObject({ lastActivityKind: "api-call", lastActivityBy: "maya@acme.ai" });
    // Re-check at +4 s, busy 40 s before it.
    expect(reading?.lastActivityAt).toBe(new Date(clock.now() - 46 * SECOND).toISOString());
    const machine = (await api.getInstances()).find((i) => i.id === "inst_7f3a");
    expect(machine?.jobState).toBe("running");
  });
});

describe("raced-teammate (B2, screen 02.15)", () => {
  it("cancels: already stopped by Priya 4 minutes ago, and the finding closes", async () => {
    const { api, clock } = createTestApi("raced-teammate");
    clock.advance(5 * MINUTE);
    await api.approveAction("act_55");
    clock.advance(10 * SECOND);
    expect(await api.getAction("act_55")).toMatchObject({
      status: "cancelled",
      error: "Already stopped by Priya 4 minutes ago.",
    });
    expect(await heroStatuses(api)).toEqual(["stopped", "stopped", "stopped"]);
    expect((await api.getBudget(SCOPE)).burnRatePerHour).toBe(22.23);
    expect((await api.getInsight("ins_19c")).insight).toMatchObject({
      status: "resolved",
      resolvedReason: "stopped-by-other",
    });
  });

  it("says how Priya stopped it: from the Instances page, with a snapshot (stoppedOutside)", async () => {
    const { api, clock } = createTestApi("raced-teammate");
    expect((await api.getInsight("ins_19c")).insight.stoppedOutside).toBeNull();
    clock.advance(5 * MINUTE);
    const approvedAt = clock.now();
    await api.approveAction("act_55");
    clock.advance(10 * SECOND);
    const { insight, action } = await api.getInsight("ins_19c");
    const recheckedAt = Date.parse(action?.steps[0]?.finishedAt ?? "");
    expect(recheckedAt).toBeGreaterThan(approvedAt);
    expect(insight.stoppedOutside).toEqual({
      by: "priya@acme.ai",
      at: new Date(recheckedAt - 4 * MINUTE).toISOString(),
      via: "instances-page",
      withSnapshot: true,
    });
  });
});

describe("stop-failed (B8, screen 02.18)", () => {
  it("fails at step 3 after a good snapshot: still running and still billed", async () => {
    const { api, clock } = createTestApi("stop-failed");
    await api.approveAction("act_55");
    clock.advance(2 * MINUTE);
    expect(await heroStatuses(api)).toEqual(["stopping", "stopping", "stopping"]);
    clock.advance(2 * MINUTE);
    const action = await api.getAction("act_55");
    expect(action).toMatchObject({
      status: "failed",
      error: "The stop request timed out after 2 minutes (STOP-504). Your snapshot is safe.",
      executedAt: null,
    });
    expect(action.steps.map((s) => s.status)).toEqual(["done", "done", "failed", "pending"]);
    expect(await heroStatuses(api)).toEqual(["running", "running", "running"]);
    expect((await api.getBudget(SCOPE)).burnRatePerHour).toBe(31.2);
    expect((await api.getInsight("ins_19c")).insight.status).toBe("open");
  });
});

describe("undo-failed (B10, screen 02.19)", () => {
  async function stoppedThenUndone() {
    const test = createTestApi("undo-failed");
    await test.api.approveAction("act_55");
    test.clock.set(test.state.startedAt + 168 * SECOND + 6 * MINUTE);
    await test.api.undoAction("act_55");
    return test;
  }

  it("fails the restart: still stopped and unbilled, the message says the snapshot is safe", async () => {
    const { api, clock } = await stoppedThenUndone();
    clock.advance(20 * SECOND);
    expect(await api.getAction("act_55")).toMatchObject({
      status: "failed",
      error:
        "The held GPUs could not be started (CAP-503). Guardian is keeping the snapshot and the hold.",
    });
    expect(await heroStatuses(api)).toEqual(["stopped", "stopped", "stopped"]);
    expect((await api.getBudget(SCOPE)).burnRatePerHour).toBe(22.23);
    expect((await api.getActivity())[0]?.kind).toBe("action-failed");
  });

  it("lets Retry restart work within the undo window", async () => {
    const { api, clock } = await stoppedThenUndone();
    clock.advance(20 * SECOND);
    expect((await api.undoAction("act_55")).status).toBe("undoing");
    clock.advance(100 * SECOND);
    expect((await api.getAction("act_55")).status).toBe("undone");
    expect(await heroStatuses(api)).toEqual(["running", "running", "running"]);
  });
});

describe("automatic-overnight (D5, screen 02.8)", () => {
  it("stopped the hero at 03:12 with nobody asked; the undo window closed at 03:25", async () => {
    const { api } = createTestApi("automatic-overnight");
    const { insight, action } = await api.getInsight("ins_19c");
    expect(insight).toMatchObject({
      status: "resolved",
      resolvedReason: "stopped",
      idleSince: "2025-11-24T01:10:00.000Z",
      // 2 h 4 min 47 s idle at $8.97 an hour.
      costSoFar: 18.66,
    });
    expect(action).toMatchObject({
      status: "completed",
      approvedBy: null,
      executedAt: "2025-11-24T03:14:51.000Z",
      undoExpiresAt: "2025-11-24T03:24:51.000Z",
    });
    expect(action?.steps[0]?.startedAt).toBe("2025-11-24T03:12:00.000Z");
    expect(await heroStatuses(api)).toEqual(["stopped", "stopped", "stopped"]);
  });

  it("logs the rule, Guardian's own approval and the completion", async () => {
    const { api } = createTestApi("automatic-overnight");
    const log = await api.getActivity();
    const messages = log.map((event) => event.message);
    expect(messages).toContain("Guardian acted under your rule: snapshot & stop 3 H100s");
    expect(messages).toContain("Re-checked: still idle");
    expect(messages).toContain("Stopped 3 H100s in training-cluster-2");
    expect(messages).toContain("Billing stopped for training-cluster-2");
    expect(messages).toContain("Sam switched “Stop idle GPUs” to Automatic");
    expect(
      log.some((event) => event.kind === "action-proposed" && event.refs.actionId === "act_55"),
    ).toBe(false);
  });

  it("has spend and savings that follow the 03:14 stop", async () => {
    const { api } = createTestApi("automatic-overnight");
    const budget = await api.getBudget(SCOPE);
    expect(budget.burnRatePerHour).toBe(22.23);
    // 4 h 49 min 13 s not billed at $8.97: $43.24 less than Monday.
    expect(budget.spentToDate).toBe(8196.76);
    expect(budget.savedThisPeriod).toBe(1283.16);
    expect((await api.getGuardianSettings()).autonomy[0]?.level).toBe("automatic");
  });
});
