import { createTestApi } from "./testing";

/**
 * Phase 6 (decision 77, contract section 9): protecting a resource cancels
 * every action on it that has not acted yet, and a budget pause re-checks
 * when its trigger fires. The Quality Gate's own tests try to break these
 * rules; these check what the screens read afterwards: the status, the
 * reason, the finding and the log.
 */
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;

const HERO = { insight: "ins_19c", action: "act_55", cluster: "clu_02" };
const BUDGET = { insight: "ins_20a", action: "act_57", cluster: "clu_03" };

describe("protecting a resource while its budget rule waits", () => {
  it("turns the rule off with the reason, logs it, and never pauses the job", async () => {
    const { api, clock } = createTestApi();
    await api.approveAction(BUDGET.action);
    await api.setProtected(BUDGET.cluster, true);

    const action = await api.getAction(BUDGET.action);
    expect(action.status).toBe("cancelled");
    expect(action.error).toBe("Protected. Guardian will not act. Nothing was changed.");
    expect(action.steps[0]?.status).toBe("cancelled");

    const log = await api.getActivity({ kinds: ["action-cancelled"] });
    expect(log[0]).toMatchObject({
      actor: "guardian",
      message: "Pause rule turned off: the job was protected. Nothing was changed.",
      refs: { actionId: BUDGET.action },
    });

    // The forecast still stands: the finding stays open, without a rule (none for a protected job).
    const { insight } = await api.getInsight(BUDGET.insight);
    expect(insight).toMatchObject({ status: "open", proposedActionId: null });

    clock.advance(48 * HOUR);
    expect((await api.getAction(BUDGET.action)).status).toBe("cancelled");
    const job = (await api.getInstances()).filter((m) => m.clusterId === BUDGET.cluster);
    expect(job.every((m) => m.status === "running")).toBe(true);
  });
});

describe("the budget pause re-checks when its trigger fires", () => {
  it("cancels at step 1 with the reason when the data went stale, and touches nothing", async () => {
    const { api, clock, state } = createTestApi();
    await api.approveAction(BUDGET.action);
    state.dataUpdatedAt = clock.now();
    clock.advance(48 * HOUR);

    const action = await api.getAction(BUDGET.action);
    expect(action.status).toBe("cancelled");
    expect(action.error).toMatch(/^Data is \d+ minutes old\. Nothing was changed\.$/);
    expect(action.steps.map((step) => step.status)).toEqual([
      "cancelled",
      "pending",
      "pending",
      "pending",
    ]);
    const log = await api.getActivity({ kinds: ["action-cancelled"] });
    expect(log[0]?.refs.actionId).toBe(BUDGET.action);
    const { insight } = await api.getInsight(BUDGET.insight);
    expect(insight).toMatchObject({ status: "open", proposedActionId: null });
  });

  it("cancels when the job became a serving workload", async () => {
    const { api, clock, state } = createTestApi();
    await api.approveAction(BUDGET.action);
    for (const record of state.instances.values()) {
      if (record.instance.clusterId === BUDGET.cluster) {
        record.instance = { ...record.instance, workloadType: "serving" };
      }
    }
    clock.advance(48 * HOUR);
    const action = await api.getAction(BUDGET.action);
    expect(action.status).toBe("cancelled");
    expect(action.error).toBe("Serving endpoint. Guardian never stops it. Nothing was changed.");
  });

  it("still pauses the job when every check passes (budget-day)", async () => {
    const { api, clock } = createTestApi("budget-day");
    await api.approveAction(BUDGET.action);
    clock.advance(5 * MINUTE);
    expect((await api.getAction(BUDGET.action)).status).toBe("completed");
  });
});

describe("protecting a cluster while its Snapshot & stop runs", () => {
  it("cancels during the snapshot, before the stop, and writes no snapshot or stop row", async () => {
    const { api, clock } = createTestApi();
    await api.approveAction(HERO.action);
    clock.advance(30 * SECOND); // the snapshot runs from 4 s to 1 min 58 s
    await api.setProtected(HERO.cluster, true);
    clock.advance(5 * MINUTE);

    const action = await api.getAction(HERO.action);
    expect(action.status).toBe("cancelled");
    expect(action.error).toBe("Protected during the snapshot. Nothing was stopped.");
    expect(action.steps.map((step) => step.status)).toEqual([
      "done",
      "cancelled",
      "pending",
      "pending",
    ]);
    const log = await api.getActivity();
    const rows = log.filter((event) => event.refs.actionId === HERO.action);
    expect(rows.map((row) => row.kind)).not.toContain("action-completed");
    expect(rows.some((row) => row.kind === "action-cancelled")).toBe(true);
    expect(rows.some((row) => /snapshot saved/i.test(row.message))).toBe(false);
  });

  it("lets a stop that has begun acting finish: protection after step 3 started changes nothing", async () => {
    const { api, clock } = createTestApi();
    await api.approveAction(HERO.action);
    clock.advance(2 * MINUTE); // step 3 (the stop) started at 1 min 58 s
    await api.setProtected(HERO.cluster, true);
    clock.advance(2 * MINUTE);
    expect((await api.getAction(HERO.action)).status).toBe("completed");
  });
});
