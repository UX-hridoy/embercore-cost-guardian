import { ApiError } from "../errors";
import { createTestApi } from "./testing";

/**
 * Phase 5c: when a finding closed (`closedAt`, decision 72) and "Stop
 * without snapshot" (edge case B5, screen 02.17).
 */
const SECOND = 1000;
const MINUTE = 60 * SECOND;

async function failure(call: Promise<unknown>): Promise<ApiError> {
  try {
    await call;
  } catch (error) {
    if (error instanceof ApiError) return error;
    throw error;
  }
  throw new Error("Expected the call to fail");
}

describe("closedAt", () => {
  it("is set on every Done finding of Monday and null on the others", async () => {
    const { api } = createTestApi();
    const insights = await api.getInsights();
    for (const insight of insights) {
      const closed = ["resolved", "dismissed", "muted"].includes(insight.status);
      expect(insight.closedAt !== null).toBe(closed);
    }
    const budgetRaised = insights.find((insight) => insight.id === "ins_d03");
    expect(budgetRaised?.closedAt).toBe("2025-11-18T10:20:00.000Z");
  });

  it("is stamped when a stop completes, at its completion", async () => {
    const { api, clock, state } = createTestApi();
    await api.approveAction("act_55");
    clock.set(state.startedAt + 3 * MINUTE);
    const { insight } = await api.getInsight("ins_19c");
    expect(insight.status).toBe("resolved");
    expect(insight.closedAt).toBe(new Date(state.startedAt + 168 * SECOND).toISOString());
  });

  it("is cleared when an undo brings the finding back to Watching", async () => {
    const { api, clock, state } = createTestApi();
    await api.approveAction("act_55");
    clock.set(state.startedAt + 4 * MINUTE);
    await api.undoAction("act_55");
    clock.advance(2 * MINUTE);
    const { insight } = await api.getInsight("ins_19c");
    expect(insight.status).toBe("watching");
    expect(insight.closedAt).toBeNull();
  });

  it("is stamped when a finding is dismissed or muted", async () => {
    const { api, state } = createTestApi();
    const muted = await api.dismissInsight("ins_19c", "actually-busy");
    expect(muted.closedAt).toBe(new Date(state.startedAt).toISOString());
  });

  it("stays null while a finding is snoozed", async () => {
    const { api, state } = createTestApi();
    const until = new Date(state.startedAt + 60 * MINUTE).toISOString();
    expect((await api.snoozeInsight("ins_19c", until)).closedAt).toBeNull();
  });

  it("is set by the scenarios that close findings in their data", async () => {
    const onTrack = await createTestApi("on-track").api.getInsight("ins_20a");
    expect(onTrack.insight.closedAt).not.toBeNull();
    const stress = await createTestApi("stress-test").api.getInsights({ status: ["dismissed"] });
    expect(stress.every((insight) => insight.closedAt !== null)).toBe(true);
  });
});

describe("stop without snapshot (B5, screen 02.17)", () => {
  it("leaves out the snapshot step and counts the full saving", async () => {
    const { api, clock, state } = createTestApi();
    const action = await api.approveAction("act_55", { withoutSnapshot: true });
    expect(action.withoutSnapshot).toBe(true);
    expect(action.steps.map((step) => step.label)).toEqual([
      "Re-check that it is still idle",
      "Stop the 3 instances",
      "Confirm billing has stopped and log the action",
    ]);
    expect(action.savingsPerDay).toBe(215.28);
    expect(action.snapshotStoragePerDay).toBe(0);

    // Re-check (4 s), stop (46 s), confirm (4 s): done in 54 seconds.
    clock.set(state.startedAt + 54 * SECOND);
    const done = await api.getAction("act_55");
    expect(done.status).toBe("completed");
    expect(done.steps.every((step) => step.status === "done")).toBe(true);
  });

  it("logs the choice in the person's name and writes no snapshot row", async () => {
    const { api, clock, state } = createTestApi();
    await api.approveAction("act_55", { withoutSnapshot: true });
    clock.set(state.startedAt + MINUTE);
    const log = await api.getActivity({ since: new Date(state.startedAt).toISOString() });
    const messages = log.map((event) => event.message);
    expect(messages).toContain("Sam approved: stop without snapshot");
    expect(messages.some((message) => message.toLowerCase().includes("snapshot of"))).toBe(false);
  });

  it("can still be undone within the window: the disk stays attached", async () => {
    const { api, clock, state } = createTestApi();
    await api.approveAction("act_55", { withoutSnapshot: true });
    clock.set(state.startedAt + 2 * MINUTE);
    expect((await api.undoAction("act_55")).status).toBe("undoing");
  });

  it("is a normal snapshot & stop when the option is left out", async () => {
    const { api } = createTestApi();
    const action = await api.approveAction("act_55");
    expect(action.withoutSnapshot).toBe(false);
    expect(action.steps).toHaveLength(4);
  });

  it("retries a failed snapshot as a stop without one", async () => {
    const { api, clock, state } = createTestApi("snapshot-failure");
    await api.approveAction("act_55");
    clock.set(state.startedAt + 10 * MINUTE);
    expect((await api.getAction("act_55")).status).toBe("failed");
    const retried = await api.retryAction("act_55", { withoutSnapshot: true });
    expect(retried.withoutSnapshot).toBe(true);
    expect(retried.attempt).toBe(2);
    expect(retried.steps).toHaveLength(3);
  });

  it("is refused for a budget action, which has no snapshot", async () => {
    const { api } = createTestApi();
    const error = await failure(api.approveAction("act_57", { withoutSnapshot: true }));
    expect(error.kind).toBe("blocked-by-rule");
  });

  it("is refused on stale data, like any approval", async () => {
    const { api } = createTestApi("stale-data");
    const error = await failure(api.approveAction("act_55", { withoutSnapshot: true }));
    expect(error.kind).toBe("blocked-by-rule");
  });
});
