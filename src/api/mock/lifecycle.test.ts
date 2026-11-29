import { ApiError } from "../errors";
import { createTestApi } from "./testing";

/**
 * Phase 4c: the undo steps, Retry, and proposing again after an undo
 * (plan/data-contract.md, sections 5 and 9; screens 02.5, 02.6, 02.16,
 * 02.18, 02.19).
 */
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const SCOPE = "project:llm-research";
const HERO_IDS = ["inst_7f3a", "inst_7f3b", "inst_7f3c"];
const UNDO_LABELS = [
  "Check the GPUs are still held for you",
  "Start the 3 instances from their disk",
  "Confirm they are running and log the undo",
];

async function failure(call: Promise<unknown>): Promise<ApiError> {
  try {
    await call;
  } catch (error) {
    if (error instanceof ApiError) return error;
    throw error;
  }
  throw new Error("Expected the call to fail");
}

type Test = ReturnType<typeof createTestApi>;

const heroStatuses = async ({ api }: Test) =>
  (await api.getInstances()).filter((i) => HERO_IDS.includes(i.id)).map((i) => i.status);

/** Approves the hero, lets it finish (2 min 48 s), waits 4 minutes and asks to undo. */
async function undoing(scenario = "monday-morning"): Promise<Test & { undoAt: number }> {
  const test = createTestApi(scenario);
  await test.api.approveAction("act_55");
  test.clock.set(test.state.startedAt + 168 * SECOND + 4 * MINUTE);
  const undoAt = test.clock.now();
  await test.api.undoAction("act_55");
  return { ...test, undoAt };
}

describe("undo steps (screens 02.5, 02.6)", () => {
  it("has no undo steps until an undo starts", async () => {
    const { api } = createTestApi();
    expect((await api.getAction("act_55")).undoSteps).toEqual([]);
  });

  it("runs the three steps word for word, taking 1 min 40 s, then undone", async () => {
    const test = await undoing();
    const { api, clock, undoAt } = test;
    let action = await api.getAction("act_55");
    expect(action.undoSteps.map((step) => step.label)).toEqual(UNDO_LABELS);
    expect(action.undoSteps.map((step) => step.estimatedSeconds)).toEqual([null, null, null]);
    expect(action.undoSteps.map((step) => step.status)).toEqual(["running", "pending", "pending"]);

    clock.set(undoAt + 50 * SECOND);
    action = await api.getAction("act_55");
    expect(action.status).toBe("undoing");
    expect(action.undoSteps.map((step) => step.status)).toEqual(["done", "running", "pending"]);
    expect(await heroStatuses(test)).toEqual(["restarting", "restarting", "restarting"]);
    expect((await api.getBudget(SCOPE)).burnRatePerHour).toBe(22.23);

    // Step 2 ends at 94 s: the machines run and bill again while step 3 confirms.
    clock.set(undoAt + 95 * SECOND);
    action = await api.getAction("act_55");
    expect(action.status).toBe("undoing");
    expect(action.undoSteps.map((step) => step.status)).toEqual(["done", "done", "running"]);
    expect(await heroStatuses(test)).toEqual(["running", "running", "running"]);
    expect((await api.getBudget(SCOPE)).burnRatePerHour).toBe(31.2);

    clock.set(undoAt + 100 * SECOND);
    action = await api.getAction("act_55");
    expect(action.status).toBe("undone");
    expect(action.undoSteps.map((step) => step.status)).toEqual(["done", "done", "done"]);
    const took =
      Date.parse(action.undoSteps[2]!.finishedAt!) - Date.parse(action.undoSteps[0]!.startedAt!);
    expect(took).toBe(100 * SECOND);
  });

  it("writes the undo row when the last step ends", async () => {
    const { api, clock, undoAt } = await undoing();
    clock.set(undoAt + 99 * SECOND);
    expect((await api.getActivity())[0]?.kind).not.toBe("action-undone");
    clock.set(undoAt + 100 * SECOND);
    expect((await api.getActivity())[0]).toMatchObject({
      kind: "action-undone",
      timestamp: new Date(undoAt + 100 * SECOND).toISOString(),
      message: "Sam undid the stop: training-cluster-2 is running again",
      detail: "Programs were not restored",
    });
  });
});

describe("a failed undo (screen 02.19)", () => {
  it("fails at step 2, the one the screen shows, and Retry restart starts again at step 1", async () => {
    const test = await undoing("undo-failed");
    const { api, clock, undoAt } = test;
    clock.set(undoAt + 20 * SECOND);
    let action = await api.getAction("act_55");
    expect(action.status).toBe("failed");
    expect(action.undoSteps.map((step) => step.status)).toEqual(["done", "failed", "pending"]);
    expect(await heroStatuses(test)).toEqual(["stopped", "stopped", "stopped"]);
    expect((await api.getActivity())[0]).toMatchObject({
      kind: "action-failed",
      timestamp: new Date(undoAt + 20 * SECOND).toISOString(),
    });

    action = await api.undoAction("act_55");
    expect(action.status).toBe("undoing");
    expect(action.undoSteps.map((step) => step.status)).toEqual(["running", "pending", "pending"]);
    expect(action.attempt).toBe(1);
    clock.advance(100 * SECOND);
    expect((await api.getAction("act_55")).status).toBe("undone");
  });
});

describe("retry (contract section 9, B4 and B8)", () => {
  it("retries a failed snapshot from the re-check: attempt 2, which succeeds", async () => {
    const { api, clock, state } = createTestApi("snapshot-failure");
    await api.approveAction("act_55");
    clock.set(state.startedAt + 44 * SECOND);
    let action = await api.getAction("act_55");
    expect(action).toMatchObject({ status: "failed", attempt: 1 });

    clock.advance(MINUTE);
    const retryAt = clock.now();
    action = await api.retryAction("act_55");
    expect(action).toMatchObject({ status: "running", attempt: 2, error: null });
    expect(action.steps.map((step) => step.status)).toEqual([
      "running",
      "pending",
      "pending",
      "pending",
    ]);
    expect(action.steps[0]?.startedAt).toBe(new Date(retryAt).toISOString());

    clock.set(retryAt + 168 * SECOND);
    action = await api.getAction("act_55");
    expect(action).toMatchObject({ status: "completed", attempt: 2 });
    expect((await api.getInsight("ins_19c")).insight.status).toBe("resolved");
    expect((await api.getActivity()).map((event) => event.message)).toContain(
      "Sam retried: snapshot & stop",
    );
  });

  it("skips the snapshot on a retry after a failed stop, because it exists", async () => {
    const test = createTestApi("stop-failed");
    const { api, clock, state } = test;
    await api.approveAction("act_55");
    clock.set(state.startedAt + (4 + 114 + 120) * SECOND);
    expect((await api.getAction("act_55")).status).toBe("failed");

    const retryAt = clock.now();
    await api.retryAction("act_55");
    clock.set(retryAt + 10 * SECOND);
    const action = await api.getAction("act_55");
    expect(action.steps.map((step) => step.status)).toEqual(["done", "done", "running", "pending"]);
    const snapshot = action.steps[1]!;
    expect(snapshot.startedAt).toBe(snapshot.finishedAt);
    expect(await heroStatuses(test)).toEqual(["stopping", "stopping", "stopping"]);

    clock.set(retryAt + (4 + 46 + 4) * SECOND);
    expect((await api.getAction("act_55")).status).toBe("completed");
    expect(await heroStatuses(test)).toEqual(["stopped", "stopped", "stopped"]);
    const snapshotRows = (await api.getActivity()).filter((event) =>
      event.message.startsWith("Snapshot of the"),
    );
    expect(snapshotRows).toHaveLength(1);
  });

  it("refuses to retry what has not failed, or a failed restart", async () => {
    const { api } = createTestApi();
    expect((await failure(api.retryAction("act_55"))).kind).toBe("conflict");

    const { api: undoApi, clock, undoAt } = await undoing("undo-failed");
    clock.set(undoAt + 20 * SECOND);
    const error = await failure(undoApi.retryAction("act_55"));
    expect(error).toMatchObject({
      kind: "conflict",
      message: "The restart failed, not the stop. Use Retry restart.",
    });
  });

  it("enforces the agent's rules again: no retry on stale data", async () => {
    const { api, clock, state } = createTestApi("snapshot-failure");
    await api.approveAction("act_55");
    clock.set(state.startedAt + MINUTE);
    expect((await api.getAction("act_55")).status).toBe("failed");
    // The feed stalls after the failure.
    state.dataUpdatedAt = clock.now();
    clock.advance(11 * MINUTE);
    const error = await failure(api.retryAction("act_55"));
    expect(error).toMatchObject({
      kind: "blocked-by-rule",
      message: "Data is 11 minutes old. Guardian won’t act until it is fresh.",
    });
  });
});

describe("proposing again after an undo (contract section 9)", () => {
  /** Undoes the hero and returns the moment it was running again (undone). */
  async function undone(): Promise<Test & { undoneAt: number }> {
    const test = await undoing();
    const undoneAt = test.undoAt + 100 * SECOND;
    test.clock.set(undoneAt);
    await test.api.getAction("act_55");
    return { ...test, undoneAt };
  }

  it("watches as just started for 30 minutes, then proposes again after 2 idle hours", async () => {
    const { api, clock, undoneAt } = await undone();
    clock.set(undoneAt + 29 * MINUTE);
    expect((await api.getInsight("ins_19c")).insight).toMatchObject({
      status: "watching",
      blockedBy: "just-started",
      proposedActionId: null,
    });

    clock.set(undoneAt + 31 * MINUTE);
    expect((await api.getInsight("ins_19c")).insight).toMatchObject({
      status: "watching",
      blockedBy: null,
    });

    const proposedAt = undoneAt + 30 * MINUTE + 2 * HOUR;
    clock.set(proposedAt - SECOND);
    expect((await api.getInsight("ins_19c")).insight.proposedActionId).toBeNull();

    clock.set(proposedAt + 5 * MINUTE);
    const { insight, action } = await api.getInsight("ins_19c");
    expect(insight).toMatchObject({
      status: "open",
      blockedBy: null,
      detectedAt: new Date(proposedAt).toISOString(),
      idleSince: new Date(undoneAt).toISOString(),
    });
    expect(action).toMatchObject({ id: "act_601", status: "proposed", attempt: 1 });
    expect(action?.id).not.toBe("act_55");
    // The cost so far counts only the new idle time: 2 h 35 min at $8.97 an hour.
    expect(insight.costSoFar).toBe(Math.round(8.97 * (155 / 60) * 100) / 100);
    expect((await api.getAction("act_55")).status).toBe("undone");

    const row = (await api.getActivity()).find((event) => event.kind === "action-proposed");
    expect(row).toMatchObject({
      timestamp: new Date(proposedAt).toISOString(),
      message: "Proposed stopping 3 idle H100s",
      detail: "Idle 2 h 30 min · high confidence",
      refs: { insightId: "ins_19c", actionId: "act_601" },
    });
    expect((await api.approveAction("act_601")).status).toBe("running");
  });

  it("waits for the idle rule's hours: 4 hours when set to 4", async () => {
    const { api, clock, undoneAt } = await undone();
    await api.updateGuardianSettings({ idleRule: { idleForHours: 4 } });
    clock.set(undoneAt + 30 * MINUTE + 3 * HOUR);
    expect((await api.getInsight("ins_19c")).insight.status).toBe("watching");
    clock.set(undoneAt + 30 * MINUTE + 4 * HOUR);
    expect((await api.getInsight("ins_19c")).insight.status).toBe("open");
  });

  it("holds the proposal while Guardian is paused and makes it on resume", async () => {
    const { api, clock, undoneAt } = await undone();
    await api.updateGuardianSettings({ paused: true });
    clock.set(undoneAt + 4 * HOUR);
    expect((await api.getInsight("ins_19c")).insight.status).toBe("watching");
    await api.updateGuardianSettings({ paused: false });
    const { insight } = await api.getInsight("ins_19c");
    expect(insight).toMatchObject({
      status: "open",
      detectedAt: new Date(clock.now()).toISOString(),
    });
  });

  it("does not propose again when the resource was protected meanwhile", async () => {
    const { api, clock, undoneAt } = await undone();
    await api.setProtected("clu_02", true);
    clock.set(undoneAt + 4 * HOUR);
    expect((await api.getInsight("ins_19c")).insight).toMatchObject({
      status: "watching",
      blockedBy: "protected",
      proposedActionId: null,
    });
  });
});
