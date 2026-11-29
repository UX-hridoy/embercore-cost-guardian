import { ApiError } from "../../errors";
import { createTestApi } from "../testing";

/**
 * Phase 4c: Monday's budget rule (contract section 9, "A budget rule";
 * screens 03.1, 03.3 and 03.4). Approving it waits for spend to reach
 * $9,500, around Wednesday 00:30, then stops finetune-llama-70b gracefully.
 */
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const SCOPE = "project:llm-research";
const FINETUNE_IDS = ["inst_9b10", "inst_9b11", "inst_9b12", "inst_9b13"];
/** $1,260 left to $9,500 at $31.20 an hour: 40 h 23 min 4.6 s, to the next second. */
const SECONDS_TO_TRIGGER = Math.ceil((1260 / 31.2) * 3600);

async function failure(call: Promise<unknown>): Promise<ApiError> {
  try {
    await call;
  } catch (error) {
    if (error instanceof ApiError) return error;
    throw error;
  }
  throw new Error("Expected the call to fail");
}

describe("Monday's budget rule (screen 03.1)", () => {
  it("is proposed by the open budget finding, waiting for $9,500", async () => {
    const { api } = createTestApi();
    const { insight, action } = await api.getInsight("ins_20a");
    expect(insight).toMatchObject({ status: "open", proposedActionId: "act_57" });
    expect(action).toMatchObject({
      type: "graceful-stop-job",
      status: "proposed",
      trigger: { atSpend: 9500 },
      attempt: 1,
    });
    expect(action?.steps.map((step) => step.label)).toEqual([
      "Tell you when spend reaches $9,500",
      "Send a stop signal and wait for the job to save",
      "Stop the 4 H200s",
      "Confirm billing has stopped and log the action",
    ]);
  });

  it("waits as approved with step 1 active until spend reaches $9,500 (screen 03.3)", async () => {
    const { api, clock, state } = createTestApi();
    clock.set(state.startedAt + 16 * MINUTE); // "Approved by Sam at 08:20"
    const approved = await api.approveAction("act_57");
    expect(approved.status).toBe("approved");
    expect(approved.executedAt).toBeNull();
    expect(approved.steps.map((step) => step.status)).toEqual([
      "running",
      "pending",
      "pending",
      "pending",
    ]);
    expect(approved.steps[0]?.startedAt).toBe(new Date(clock.now()).toISOString());

    clock.set(state.startedAt + (SECONDS_TO_TRIGGER - 1) * SECOND);
    expect((await api.getAction("act_57")).status).toBe("approved");
    expect((await api.getBudget(SCOPE)).spentToDate).toBeLessThan(9500);
  });

  it("runs when the clock brings spend to $9,500, around Wednesday 00:30 (screen 03.4)", async () => {
    const { api, clock, state } = createTestApi();
    await api.approveAction("act_57");
    const triggeredAt = state.startedAt + SECONDS_TO_TRIGGER * SECOND;
    expect(new Date(triggeredAt).toISOString()).toBe("2025-11-26T00:27:05.000Z");

    clock.set(triggeredAt + MINUTE);
    let action = await api.getAction("act_57");
    expect(action.status).toBe("running");
    expect(action.steps[0]).toMatchObject({
      status: "done",
      finishedAt: new Date(triggeredAt).toISOString(),
    });
    expect(action.steps[1]?.status).toBe("running");

    clock.set(triggeredAt + 250 * SECOND); // 4 min 10 s
    action = await api.getAction("act_57");
    expect(action.status).toBe("completed");
    const finetune = (await api.getInstances()).filter((i) => FINETUNE_IDS.includes(i.id));
    expect(finetune.every((i) => i.status === "stopped")).toBe(true);
    const budget = await api.getBudget(SCOPE);
    expect(budget.burnRatePerHour).toBe(15.28);
    expect(budget.spentToDate).toBeGreaterThanOrEqual(9500);
    // Spend is recorded day by day across Monday, Tuesday and Wednesday.
    expect(budget.dailySpend.slice(-3).map((day) => day.date)).toEqual([
      "2025-11-24",
      "2025-11-25",
      "2025-11-26",
    ]);
    expect((await api.getActivity())[0]).toMatchObject({
      kind: "action-completed",
      message: "finetune-llama-70b saved its work and stopped",
    });
  });

  it("triggers later when stopping the idle cluster slows spend", async () => {
    const { api, clock, state } = createTestApi();
    await api.approveAction("act_55");
    await api.approveAction("act_57");
    clock.set(state.startedAt + (SECONDS_TO_TRIGGER + 60) * SECOND);
    expect((await api.getAction("act_57")).status).toBe("approved");
  });

  it("can be turned off until it triggers, and not after", async () => {
    const { api, clock, state } = createTestApi();
    await api.approveAction("act_57");
    clock.advance(MINUTE);
    const cancelled = await api.cancelAction("act_57");
    expect(cancelled.status).toBe("cancelled");
    expect(cancelled.steps[0]?.status).toBe("cancelled");
    expect((await api.getActivity())[0]).toMatchObject({
      kind: "action-cancelled",
      message: "Sam turned off the pause rule",
    });
    clock.set(state.startedAt + (SECONDS_TO_TRIGGER + 600) * SECOND);
    expect((await api.getAction("act_57")).status).toBe("cancelled");

    const later = createTestApi();
    await later.api.approveAction("act_57");
    later.clock.set(later.state.startedAt + (SECONDS_TO_TRIGGER + 30) * SECOND);
    expect((await failure(later.api.cancelAction("act_57"))).kind).toBe("conflict");
  });
});

describe("a budget already past its trigger", () => {
  it.each(["budget-day", "over-budget"])("%s: approving runs at once", async (scenario) => {
    const { api } = createTestApi(scenario);
    const action = await api.approveAction("act_57");
    expect(action.status).toBe("running");
    expect(action.trigger).toEqual({ atSpend: 9500 });
    expect(action.steps[0]?.status).toBe("done");
  });
});
