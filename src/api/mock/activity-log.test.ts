import { createTestApi } from "./testing";

/**
 * Phase 4c: Monday's activity log and the "This month" card, as screen
 * 05.1 draws them, and the Done findings they add up from.
 */
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const SUNDAY = Date.UTC(2025, 10, 23);

/** The rows of a log from Sunday on, as [actor, time, message, detail, amount]. */
const rows = (
  events: Awaited<ReturnType<ReturnType<typeof createTestApi>["api"]["getActivity"]>>,
) =>
  events
    .filter((event) => Date.parse(event.timestamp) >= SUNDAY)
    .map((event) => [
      event.actor,
      event.timestamp.slice(5, 16),
      event.message,
      event.detail,
      event.amount,
    ]);

describe("Monday's seeded log (screen 05.1)", () => {
  it("has exactly the rows of Sunday and Monday before 08:04, newest first", async () => {
    const { api } = createTestApi();
    expect(rows(await api.getActivity())).toEqual([
      [
        "maya@acme.ai",
        "11-24T07:40",
        "Maya dismissed: actually busy",
        "sweep-runner-1 · muted for 7 days",
        null,
      ],
      [
        "guardian",
        "11-23T23:10",
        "Forecast: budget runs out Wednesday afternoon",
        "llm-research · $7,962 of $10,000",
        null,
      ],
      [
        "guardian",
        "11-23T10:10",
        "Proposed stopping 3 idle H100s",
        "Idle 2 h · high confidence",
        { usd: 17.94, per: null, effect: "wasted" },
      ],
      [
        "guardian",
        "11-23T08:10",
        "Noticed training-cluster-2 went quiet",
        "Job ended · watching",
        null,
      ],
    ]);
  });

  it("links the forecast to its finding and its pause rule", async () => {
    const { api } = createTestApi();
    const forecast = (await api.getActivity()).find((event) => event.id === "evt_201");
    expect(forecast?.refs).toEqual({
      insightId: "ins_20a",
      actionId: "act_57",
      resourceIds: ["bud_01"],
    });
    expect((await api.getInsight("ins_20a")).insight.detectedAt).toBe("2025-11-23T23:10:00.000Z");
  });
});

describe("the log of an approved stop (screen 05.1)", () => {
  it("writes the approval and each step, in 05.1's words", async () => {
    const { api, clock, state } = createTestApi();
    const approvedAt = state.startedAt + 7 * MINUTE + 30 * SECOND; // 08:11:30
    clock.set(approvedAt);
    await api.approveAction("act_55");
    clock.set(approvedAt + 168 * SECOND);
    const log = rows(await api.getActivity()).slice(0, 5);
    expect(log).toEqual([
      [
        "system",
        "11-24T08:14",
        "Billing stopped for training-cluster-2",
        "Confirmed and logged",
        { usd: 8.97, per: "hour", effect: "saves" },
      ],
      [
        "guardian",
        "11-24T08:14",
        "Stopped 3 H100s in training-cluster-2",
        "GPUs held for undo until 08:24",
        null,
      ],
      [
        "system",
        "11-24T08:13",
        "Snapshot of the 80 GB disk saved",
        "us-east · took 1 min 54 s",
        { usd: 0.4, per: "day", effect: "costs" },
      ],
      ["guardian", "11-24T08:11", "Re-checked: still idle", "5 of 5 signals", null],
      [
        "sam@acme.ai",
        "11-24T08:11",
        "Sam approved: snapshot & stop",
        "From the review panel",
        null,
      ],
    ]);
    const kinds = (await api.getActivity()).slice(0, 5).map((event) => event.kind);
    expect(kinds).toEqual([
      "action-completed",
      "action-step",
      "action-step",
      "action-step",
      "action-approved",
    ]);
  });
});

describe("the This month card (getActivitySummary)", () => {
  it("adds up Monday's 14 Done findings: 5 actions, 3 approved, 2 automatic, 3 muted", async () => {
    const { api } = createTestApi();
    expect(await api.getActivitySummary()).toEqual({
      periodStart: "2025-11-01T00:00:00.000Z",
      saved: 1240,
      savedPreviousPeriod: 1050.85,
      savedByWeek: [
        { weekStart: "2025-11-01", amount: 180 },
        { weekStart: "2025-11-08", amount: 310 },
        { weekStart: "2025-11-15", amount: 290 },
        { weekStart: "2025-11-22", amount: 460 },
      ],
      actionsTaken: 5,
      approved: 3,
      automatic: 2,
      undone: 0,
      stoppedIdleClusters: 5,
      pausedJobsAtBudget: 0,
      mutedAsBusy: 3,
    });
  });

  it("counts the hero once stopped: 6 actions, 4 approved, and its saving this week", async () => {
    const { api, clock, state } = createTestApi();
    await api.approveAction("act_55");
    clock.set(state.startedAt + 164 * SECOND + 60 * MINUTE);
    const summary = await api.getActivitySummary();
    expect(summary).toMatchObject({
      actionsTaken: 6,
      approved: 4,
      automatic: 2,
      stoppedIdleClusters: 6,
    });
    expect(summary.saved).toBe((await api.getBudget("project:llm-research")).savedThisPeriod);
    expect(summary.savedByWeek.at(-1)?.amount).toBe(468.95);
  });

  it("counts an undo", async () => {
    const { api, clock, state } = createTestApi();
    await api.approveAction("act_55");
    clock.set(state.startedAt + 168 * SECOND);
    await api.undoAction("act_55");
    clock.advance(100 * SECOND);
    expect((await api.getActivitySummary()).undone).toBe(1);
  });
});
