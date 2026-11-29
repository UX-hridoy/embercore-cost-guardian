import { ApiError } from "../errors";
import type { Instance } from "../schemas";
import { confidenceFor, judgeFinding } from "./agent";
import { fiveSignals, idleFinding } from "./scenarios/findings";
import { buildResource } from "./scenarios/fleet";
import { buildHero } from "./scenarios/monday-hero";
import { MONDAY_RESOURCES } from "./scenarios/monday-morning";
import { JOB_ENDED, LAST_API_CALL, NOW } from "./scenarios/timeline";
import { createTestApi } from "./testing";

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HERO_IDS = ["inst_7f3a", "inst_7f3b", "inst_7f3c"];

/** The hero's machines among a list of instances. */
const hero = <T extends { id: string }>(instances: T[]) =>
  instances.filter((instance) => HERO_IDS.includes(instance.id));

/** Runs a call that must fail and returns its error. */
async function failure(call: Promise<unknown>): Promise<ApiError> {
  try {
    await call;
  } catch (error) {
    if (error instanceof ApiError) return error;
    throw error;
  }
  throw new Error("Expected the call to fail");
}

/** All five signals idle for 24 hours, as on the hero. */
const allIdle = fiveSignals({
  from: JOB_ENDED,
  to: NOW,
  gpu: 4,
  vramGb: 1.2,
  vramFlat: true,
  cpu: 2,
  networkMBps: 0.1,
  lastActivityAt: LAST_API_CALL,
});

/** The hero's machines with some facts changed. */
function heroFacts(change: Partial<Instance> = {}): Instance[] {
  return buildHero({ facts: change }).machines.map((record) => record.instance);
}

const judge = (instances: Instance[], dataAgeMinutes = 0) =>
  judgeFinding({
    instances,
    evidence: allIdle,
    dataAgeMinutes,
    lastActivityAt: LAST_API_CALL,
    now: NOW,
  });

describe("the agent's judgement", () => {
  it("counts confidence: 5 is High, 3–4 Medium, fewer Low, capped at Medium without the helper", () => {
    expect(confidenceFor(5, false)).toBe("high");
    expect(confidenceFor(4, false)).toBe("medium");
    expect(confidenceFor(3, false)).toBe("medium");
    expect(confidenceFor(1, false)).toBe("low");
    expect(confidenceFor(5, true)).toBe("medium");
  });

  it("proposes a stop for an idle, unprotected, on-demand cluster with fresh data", () => {
    expect(judge(heroFacts())).toMatchObject({
      type: "idle",
      confidence: "high",
      blockedBy: null,
      proposes: true,
    });
  });

  it("makes no new proposal on data older than 10 minutes", () => {
    expect(judge(heroFacts(), 12)).toMatchObject({ blockedBy: "stale-data", proposes: false });
  });

  it("never proposes a stop for a serving workload", () => {
    expect(judge(heroFacts({ workloadType: "serving" }))).toMatchObject({
      blockedBy: "serving",
      proposes: false,
    });
    const prod = buildResource("prodInference", MONDAY_RESOURCES.prodInference);
    const finding = idleFinding({
      id: "ins_x",
      machines: prod,
      headline: "x",
      confidenceReason: "x",
      evidence: allIdle,
      costAtStart: 0,
      savingsPerDay: 100,
      idleSince: JOB_ENDED,
      detectedAt: NOW,
      proposal: { id: "act_x", impact: "x", snapshotSizeGb: 1, snapshotStoragePerDay: 0 },
    });
    expect(finding.action).toBeNull();
    expect(finding.insight.insight).toMatchObject({ status: "watching", proposedActionId: null });
  });

  it("never proposes a stop for reserved capacity: an unused commitment saving nothing", () => {
    const facts = heroFacts({ capacityType: "reserved" });
    expect(judge(facts)).toMatchObject({ type: "unused-commitment", proposes: false });
    const finding = idleFinding({
      id: "ins_r",
      machines: buildHero({ facts: { capacityType: "reserved" } }).machines,
      headline: "x",
      confidenceReason: "x",
      evidence: allIdle,
      costAtStart: 0,
      savingsPerDay: 214.88,
      idleSince: JOB_ENDED,
      detectedAt: NOW,
      proposal: { id: "act_r", impact: "x", snapshotSizeGb: 80, snapshotStoragePerDay: 0.4 },
    });
    expect(finding.action).toBeNull();
    expect(finding.insight.insight.savingsPerDay).toBe(0);
  });

  it("never proposes for a protected resource", () => {
    expect(judge(heroFacts({ protected: true }))).toMatchObject({
      blockedBy: "protected",
      proposes: false,
    });
  });
});

describe("the agent's rules at approval", () => {
  it("refuses to act on stale data", async () => {
    const { api, state, clock } = createTestApi();
    state.dataUpdatedAt = clock.now() - 12 * MINUTE;
    const error = await failure(api.approveAction("act_55"));
    expect(error.kind).toBe("blocked-by-rule");
    expect(error.message).toBe("Data is 12 minutes old. Guardian won’t act until it is fresh.");
    expect((await api.getAction("act_55")).status).toBe("proposed");
  });

  it("refuses to act on a protected resource", async () => {
    const { api, state } = createTestApi();
    state.instances.get("inst_7f3b")!.instance.protected = true;
    const error = await failure(api.approveAction("act_55"));
    expect(error).toMatchObject({
      kind: "blocked-by-rule",
      message: "Protected. Guardian will not act.",
    });
  });

  it("withdraws the proposal when a resource is marked protected", async () => {
    const { api } = createTestApi();
    await api.setProtected("inst_7f3a", true);
    const { insight, action } = await api.getInsight("ins_19c");
    expect(insight).toMatchObject({
      status: "watching",
      blockedBy: "protected",
      proposedActionId: null,
    });
    expect(action).toBeNull();
    expect((await api.getAction("act_55")).status).toBe("cancelled");
  });

  it("gives a second approval of the same action a conflict", async () => {
    const { api } = createTestApi();
    await api.approveAction("act_55");
    const error = await failure(api.approveAction("act_55"));
    expect(error.kind).toBe("conflict");
  });
});

describe("an approved action, step by step", () => {
  it("advances its steps with time and stops billing when the stop ends", async () => {
    const { api, clock } = createTestApi();
    const start = clock.now();
    const approved = await api.approveAction("act_55");
    expect(approved.status).toBe("running");
    expect(approved.steps.map((s) => s.status)).toEqual([
      "running",
      "pending",
      "pending",
      "pending",
    ]);
    expect(approved.approvedBy).toBe("sam@acme.ai");

    clock.set(start + 10 * SECOND);
    let action = await api.getAction("act_55");
    expect(action.steps.map((s) => s.status)).toEqual(["done", "running", "pending", "pending"]);
    expect((await api.getInstances()).find((i) => i.id === "inst_7f3a")?.status).toBe(
      "snapshotting",
    );

    clock.set(start + 2 * MINUTE);
    action = await api.getAction("act_55");
    expect(action.steps.map((s) => s.status)).toEqual(["done", "done", "running", "pending"]);
    expect((await api.getInstances()).find((i) => i.id === "inst_7f3a")?.status).toBe("stopping");

    clock.set(start + 165 * SECOND);
    action = await api.getAction("act_55");
    expect(action.steps.map((s) => s.status)).toEqual(["done", "done", "done", "running"]);
    expect((await api.getBudget("project:llm-research")).burnRatePerHour).toBe(22.23);
    expect(hero(await api.getInstances()).every((i) => i.status === "stopped")).toBe(true);

    clock.set(start + 168 * SECOND);
    action = await api.getAction("act_55");
    expect(action.status).toBe("completed");
    expect(action.executedAt).toBe(new Date(start + 168 * SECOND).toISOString());
    expect(action.undoExpiresAt).toBe(new Date(start + 168 * SECOND + 10 * MINUTE).toISOString());
    expect(action.steps.map((s) => s.label)).toEqual([
      "Re-check that it is still idle",
      "Take a snapshot of the disk",
      "Stop the 3 instances",
      "Confirm billing has stopped and log the action",
    ]);

    const { insight } = await api.getInsight("ins_19c");
    expect(insight.status).toBe("resolved");
    // Waste stopped growing when the cluster stopped, 164 s after approval.
    expect(insight.costSoFar).toBe(Math.round((214.2 + (8.97 * 164) / 3600) * 100) / 100);
    clock.set(start + 30 * MINUTE);
    expect((await api.getInsight("ins_19c")).insight.costSoFar).toBe(insight.costSoFar);

    const kinds = (await api.getActivity()).map((event) => event.kind);
    expect(kinds.slice(0, 5)).toEqual([
      "action-completed",
      "action-step",
      "action-step",
      "action-step",
      "action-approved",
    ]);
  });

  it("writes the same history whether it is polled often or once", async () => {
    const often = createTestApi();
    const once = createTestApi();
    await often.api.approveAction("act_55");
    await once.api.approveAction("act_55");
    for (let second = 0; second <= 200; second += 7) {
      often.clock.set(often.state.startedAt + second * SECOND);
      await often.api.getAction("act_55");
    }
    once.clock.set(once.state.startedAt + 200 * SECOND);
    expect(await once.api.getActivity()).toEqual(await often.api.getActivity());
  });

  it("cancels at the re-check with nothing changed when the cluster became busy", async () => {
    const { api, state, clock } = createTestApi();
    const start = clock.now();
    for (const id of ["inst_7f3a", "inst_7f3b", "inst_7f3c"])
      state.instances.get(id)!.busyFrom = start + 2 * SECOND;
    await api.approveAction("act_55");
    clock.set(start + 10 * SECOND);

    const action = await api.getAction("act_55");
    expect(action.status).toBe("cancelled");
    expect(action.steps.map((s) => s.status)).toEqual([
      "cancelled",
      "pending",
      "pending",
      "pending",
    ]);
    expect(action.error).toBe("It became busy 2 seconds ago. Nothing was changed.");
    expect(hero(await api.getInstances()).every((i) => i.status === "running")).toBe(true);
    expect((await api.getBudget("project:llm-research")).burnRatePerHour).toBe(31.2);
    expect((await api.getInsight("ins_19c")).insight).toMatchObject({
      status: "resolved",
      resolvedReason: "became-busy",
    });
  });

  it("stops nothing when the snapshot fails", async () => {
    const { api, clock } = createTestApi("snapshot-failure");
    const start = clock.now();
    await api.approveAction("act_55");
    clock.set(start + MINUTE);

    const action = await api.getAction("act_55");
    expect(action.status).toBe("failed");
    expect(action.steps.map((s) => s.status)).toEqual(["done", "failed", "pending", "pending"]);
    expect(action.error).toBe(
      "Snapshot storage in us-east is full (SNAP-409). Free up space or raise the storage limit, then retry.",
    );
    expect(action.executedAt).toBeNull();
    expect(hero(await api.getInstances()).every((i) => i.status === "running")).toBe(true);
    expect((await api.getBudget("project:llm-research")).burnRatePerHour).toBe(31.2);
    const { insight } = await api.getInsight("ins_19c");
    expect(insight.status).toBe("open");
    // Still idle and billed: one minute later the waste reads $214.35, as on screen 02.16.
    expect(insight.costSoFar).toBe(214.35);
    expect((await api.getActivity({ kinds: ["action-failed"] }))[0]?.message).toBe(action.error);
  });
});

describe("undo", () => {
  async function completed() {
    const test = createTestApi();
    await test.api.approveAction("act_55");
    test.clock.set(test.state.startedAt + 168 * SECOND);
    return test;
  }

  it("restarts the cluster before the window closes, taking 1 min 40 s", async () => {
    const { api, clock } = await completed();
    clock.advance(9 * MINUTE);
    expect((await api.undoAction("act_55")).status).toBe("undoing");
    expect(hero(await api.getInstances()).every((i) => i.status === "restarting")).toBe(true);
    expect((await api.getBudget("project:llm-research")).burnRatePerHour).toBe(22.23);
    clock.advance(100 * SECOND);
    const action = await api.getAction("act_55");
    expect(action.status).toBe("undone");
    expect(hero(await api.getInstances()).every((i) => i.status === "running")).toBe(true);
    expect((await api.getBudget("project:llm-research")).burnRatePerHour).toBe(31.2);
    expect((await api.getActivity())[0]?.kind).toBe("action-undone");
    expect((await failure(api.undoAction("act_55"))).kind).toBe("conflict");
  });

  it("is refused once the 10-minute window has closed", async () => {
    const { api, clock } = await completed();
    clock.advance(10 * MINUTE);
    const error = await failure(api.undoAction("act_55"));
    expect(error.kind).toBe("blocked-by-rule");
    expect(error.message).toContain("Restart from the snapshot when H100s are available");
    expect((await api.getAction("act_55")).status).toBe("completed");
  });

  it("is refused for an action that has not finished", async () => {
    const { api } = createTestApi();
    expect((await failure(api.undoAction("act_55"))).kind).toBe("conflict");
  });
});

describe("other mutations and their rules", () => {
  it("cancels a proposal, after which it cannot be approved", async () => {
    const { api } = createTestApi();
    expect((await api.cancelAction("act_55")).status).toBe("cancelled");
    expect((await failure(api.approveAction("act_55"))).kind).toBe("conflict");
  });

  it("mutes a finding dismissed as actually busy for 7 days and withdraws its proposal", async () => {
    const { api } = createTestApi();
    const insight = await api.dismissInsight("ins_19c", "actually-busy");
    expect(insight).toMatchObject({
      status: "muted",
      dismissReason: "actually-busy",
      mutedUntil: "2025-12-01T08:04:00.000Z",
    });
    expect((await api.getAction("act_55")).status).toBe("cancelled");
    expect((await api.getActivity())[0]?.kind).toBe("insight-dismissed");
  });

  it("snoozes until a future time, and the snooze ends by itself", async () => {
    const { api, clock } = createTestApi();
    const until = new Date(clock.now() + 60 * MINUTE).toISOString();
    expect((await api.snoozeInsight("ins_19c", until)).status).toBe("snoozed");
    clock.advance(61 * MINUTE);
    expect((await api.getInsight("ins_19c")).insight.status).toBe("open");
    expect((await failure(api.snoozeInsight("ins_19c", new Date(0).toISOString()))).kind).toBe(
      "invalid-request",
    );
  });

  it("keeps the warning below the pause point", async () => {
    const { api } = createTestApi();
    const error = await failure(api.updateBudget("project:llm-research", { warnAtPercent: 96 }));
    expect(error).toMatchObject({ kind: "invalid-request", message: "Must be below 95%." });
    const raised = await api.updateBudget("project:llm-research", { limit: 14_000 });
    expect(raised.limit).toBe(14_000);
  });

  it("never lets storage deletion run automatically", async () => {
    const { api } = createTestApi();
    expect((await failure(api.updateAutonomy("delete-storage", "automatic"))).kind).toBe(
      "blocked-by-rule",
    );
    expect((await api.updateAutonomy("snapshot-and-stop", "automatic")).level).toBe("automatic");
  });
});
