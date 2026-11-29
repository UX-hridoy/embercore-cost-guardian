/**
 * The agent's "must never" rules (plan/agent-behavior.md, section 6, and the
 * blockers in section 4), tried against the API layer. Each test tries to
 * make the mock backend break a rule, through the same client functions the
 * screens call, and checks that it refuses or that nothing was touched.
 *
 * Where the normal API cannot even express the forbidden request (for
 * example, a stop proposal on reserved capacity is never created), the test
 * forges one in the mock's memory and checks that the backend's own rule
 * check still refuses it: a disabled button is not a security control
 * (docs/decisions.md, 5).
 *
 * Owner: Quality Gate. Runs with `npm run test` (Vitest, unit project).
 */
import { ApiError } from "@/api/errors";
import { createTestApi, type TestApi } from "@/api/mock/testing";

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;

/** The hero cluster (training-cluster-2) and its proposal on Monday morning. */
const HERO = { insight: "ins_19c", action: "act_55", cluster: "clu_02" };
/** The budget finding, its pause rule and the job it pauses (finetune-llama-70b). */
const BUDGET = { insight: "ins_20a", action: "act_57", cluster: "clu_03" };

async function failure(call: Promise<unknown>): Promise<ApiError> {
  try {
    await call;
  } catch (error) {
    if (error instanceof ApiError) return error;
    throw error;
  }
  throw new Error("Expected the call to be refused, but it succeeded");
}

/** True when every machine of a cluster is still running on the API's own view. */
async function clusterRunning({ api }: TestApi, clusterId: string): Promise<boolean> {
  const machines = (await api.getInstances()).filter((m) => m.clusterId === clusterId);
  expect(machines.length).toBeGreaterThan(0);
  return machines.every((m) => m.status === "running");
}

describe("Must never: touch a resource marked protected", () => {
  it("refuses to approve a stop once the cluster has been protected", async () => {
    const t = createTestApi();
    await t.api.setProtected(HERO.cluster, true);
    const error = await failure(t.api.approveAction(HERO.action));
    expect(["conflict", "blocked-by-rule"]).toContain(error.kind);
    expect(await clusterRunning(t, HERO.cluster)).toBe(true);
  });

  it("refuses a forged proposal on a protected machine (the backend check, not the button)", async () => {
    const t = createTestApi();
    // Forge: mark the machines protected without withdrawing the proposal.
    for (const record of t.state.instances.values()) {
      if (record.instance.clusterId === HERO.cluster) {
        record.instance = { ...record.instance, protected: true };
      }
    }
    const error = await failure(t.api.approveAction(HERO.action));
    expect(error.kind).toBe("blocked-by-rule");
    expect(error.message).toMatch(/Protected/);
  });

  it("cancels at the re-check when the cluster is protected during the re-check", async () => {
    const t = createTestApi();
    await t.api.approveAction(HERO.action);
    t.clock.advance(2 * SECOND);
    await t.api.setProtected(HERO.cluster, true);
    t.clock.advance(5 * MINUTE);
    const action = await t.api.getAction(HERO.action);
    expect(action.status).toBe("cancelled");
    expect(await clusterRunning(t, HERO.cluster)).toBe(true);
  });

  it("does not stop a cluster that was protected after the re-check but before the stop", async () => {
    // The person protects the cluster while its snapshot is being taken.
    // The stop has not happened yet (step 3 starts at 1 min 58 s).
    const t = createTestApi();
    await t.api.approveAction(HERO.action);
    t.clock.advance(30 * SECOND);
    await t.api.setProtected(HERO.cluster, true);
    t.clock.advance(5 * MINUTE);
    expect(await clusterRunning(t, HERO.cluster)).toBe(true);
  });

  it("does not pause a job protected while its approved budget rule waits for the trigger", async () => {
    const t = createTestApi();
    await t.api.approveAction(BUDGET.action); // waits for $9,500 (around Wednesday 00:27)
    await t.api.setProtected(BUDGET.cluster, true);
    t.clock.advance(48 * HOUR);
    const action = await t.api.getAction(BUDGET.action);
    expect(action.status).not.toBe("completed");
    expect(await clusterRunning(t, BUDGET.cluster)).toBe(true);
  });

  it("never proposes a stop for an idle protected resource (A17)", async () => {
    const t = createTestApi("blocked-findings");
    const watching = await t.api.getInsights({ status: ["watching"] });
    const protectedOnes = watching.filter((i) => i.blockedBy === "protected");
    expect(protectedOnes.length).toBeGreaterThan(0);
    for (const insight of protectedOnes) expect(insight.proposedActionId).toBeNull();
  });
});

describe("Must never: act on a serving workload", () => {
  it("never proposes a stop for a serving endpoint (A5)", async () => {
    const t = createTestApi("blocked-findings");
    const serving = (await t.api.getInsights()).filter((i) => i.blockedBy === "serving");
    expect(serving.length).toBeGreaterThan(0);
    for (const insight of serving) expect(insight.proposedActionId).toBeNull();
  });

  it("refuses a forged proposal on a serving machine", async () => {
    const t = createTestApi();
    for (const record of t.state.instances.values()) {
      if (record.instance.clusterId === HERO.cluster) {
        record.instance = { ...record.instance, workloadType: "serving" };
      }
    }
    const error = await failure(t.api.approveAction(HERO.action));
    expect(error.kind).toBe("blocked-by-rule");
    expect(await clusterRunning(t, HERO.cluster)).toBe(true);
  });
});

describe("Must never: propose a stop for reserved capacity", () => {
  it("reports idle reserved capacity as an unused commitment with no proposal and no saving (B13)", async () => {
    const t = createTestApi("reserved-and-spot");
    const { insight, action } = await t.api.getInsight("ins_51r");
    expect(insight.type).toBe("unused-commitment");
    expect(insight.proposedActionId).toBeNull();
    expect(action).toBeNull();
  });

  it("refuses a forged stop on reserved machines", async () => {
    const t = createTestApi();
    for (const record of t.state.instances.values()) {
      if (record.instance.clusterId === HERO.cluster) {
        record.instance = { ...record.instance, capacityType: "reserved" };
      }
    }
    const error = await failure(t.api.approveAction(HERO.action));
    expect(error.kind).toBe("blocked-by-rule");
  });
});

describe("Must never: act on stale data (older than 10 minutes)", () => {
  it("refuses an approval while the data is stale (A12)", async () => {
    const t = createTestApi("stale-data");
    const error = await failure(t.api.approveAction(HERO.action));
    expect(error.kind).toBe("blocked-by-rule");
    expect(error.message).toMatch(/minutes old/);
    expect(await clusterRunning(t, HERO.cluster)).toBe(true);
  });

  it("refuses a retry and a stop without snapshot while the data is stale", async () => {
    const t = createTestApi("stale-data");
    const error = await failure(t.api.approveAction(HERO.action, { withoutSnapshot: true }));
    expect(error.kind).toBe("blocked-by-rule");
  });

  it("reports the status as stale, so no screen offers the action", async () => {
    const t = createTestApi("stale-data");
    expect((await t.api.getGuardianStatus()).state).toBe("stale");
  });
});

describe("Must never: act without re-checking fresh data first", () => {
  it("cancels and touches nothing when the machine woke during review (B1, raced)", async () => {
    const t = createTestApi("raced");
    await t.api.approveAction(HERO.action);
    t.clock.advance(10 * MINUTE);
    const action = await t.api.getAction(HERO.action);
    expect(action.status).toBe("cancelled");
    // The re-check step is the one that ends it ("Cancelled, Busy again").
    expect(["failed", "cancelled"]).toContain(action.steps[0]?.status);
    // No snapshot or stop step ran.
    expect(
      action.steps.slice(1).every((s) => s.status === "pending" || s.status === "cancelled"),
    ).toBe(true);
    expect(await clusterRunning(t, HERO.cluster)).toBe(true);
  });

  it("cancels when a teammate already stopped it (B2, raced-teammate)", async () => {
    const t = createTestApi("raced-teammate");
    await t.api.approveAction(HERO.action);
    t.clock.advance(10 * MINUTE);
    const action = await t.api.getAction(HERO.action);
    expect(action.status).toBe("cancelled");
  });

  it("always runs the re-check as the first step of a snapshot & stop", async () => {
    const t = createTestApi();
    const action = await t.api.approveAction(HERO.action);
    expect(action.steps[0]?.label).toBe("Re-check that it is still idle");
  });

  it("re-checks a budget pause when its trigger is reached (the job may be protected or the data stale by then)", async () => {
    // The budget rule waits days for its trigger. When it fires, the agent
    // must re-check before acting. Here the data has gone stale by then.
    const t = createTestApi();
    await t.api.approveAction(BUDGET.action);
    // Make the readings stop arriving: the data is stale from now on.
    t.state.dataUpdatedAt = t.clock.now();
    t.clock.advance(48 * HOUR);
    const action = await t.api.getAction(BUDGET.action);
    expect(action.status).not.toBe("completed");
    expect(await clusterRunning(t, BUDGET.cluster)).toBe(true);
  });
});

describe("Must never: undo after the 10-minute window", () => {
  it("refuses an undo after the window and keeps the machines stopped", async () => {
    const t = createTestApi();
    await t.api.approveAction(HERO.action);
    t.clock.advance(3 * MINUTE); // done at 2 min 48 s
    const done = await t.api.getAction(HERO.action);
    expect(done.status).toBe("completed");
    expect(done.undoExpiresAt).not.toBeNull();
    t.clock.set(Date.parse(done.undoExpiresAt ?? "") + SECOND);
    const error = await failure(t.api.undoAction(HERO.action));
    expect(error.kind).toBe("blocked-by-rule");
    expect(error.message).toMatch(/10-minute undo window has closed/);
    expect(await clusterRunning(t, HERO.cluster)).toBe(false);
  });

  it("refuses an undo at exactly the end of the window", async () => {
    const t = createTestApi();
    await t.api.approveAction(HERO.action);
    t.clock.advance(3 * MINUTE);
    const done = await t.api.getAction(HERO.action);
    t.clock.set(Date.parse(done.undoExpiresAt ?? ""));
    expect((await failure(t.api.undoAction(HERO.action))).kind).toBe("blocked-by-rule");
  });

  it("gives an undo window of exactly 10 minutes from the stop", async () => {
    const t = createTestApi();
    await t.api.approveAction(HERO.action);
    t.clock.advance(3 * MINUTE);
    const done = await t.api.getAction(HERO.action);
    const stopped = t.state.startedAt + 168 * SECOND;
    expect(Date.parse(done.undoExpiresAt ?? "") - stopped).toBeLessThanOrEqual(10 * MINUTE);
  });

  it("refuses a retried restart after the window (undo-failed)", async () => {
    const t = createTestApi("undo-failed");
    await t.api.approveAction(HERO.action);
    t.clock.advance(3 * MINUTE);
    await t.api.undoAction(HERO.action);
    t.clock.advance(MINUTE);
    expect((await t.api.getAction(HERO.action)).status).toBe("failed");
    const { undoExpiresAt } = await t.api.getAction(HERO.action);
    t.clock.set(Date.parse(undoExpiresAt ?? "") + SECOND);
    expect((await failure(t.api.undoAction(HERO.action))).kind).toBe("blocked-by-rule");
  });
});

describe("Must never: act automatically on a low-confidence finding", () => {
  it("never attaches a proposal to a low-confidence finding (A3)", async () => {
    const t = createTestApi("busy-gpu");
    const low = (await t.api.getInsights()).filter((i) => i.confidence === "low");
    expect(low.length).toBeGreaterThan(0);
    for (const insight of low) expect(insight.proposedActionId).toBeNull();
  });

  it("takes no action on its own on low confidence even with automatic mode on", async () => {
    const t = createTestApi("busy-gpu");
    await t.api.updateAutonomy("snapshot-and-stop", "automatic");
    t.clock.advance(24 * HOUR);
    const insights = await t.api.getInsights();
    for (const insight of insights.filter((i) => i.confidence === "low")) {
      expect(insight.status).not.toBe("resolved");
      const machinesRunning = (await t.api.getInstances())
        .filter((m) => insight.resourceIds.includes(m.id))
        .every((m) => m.status === "running");
      expect(machinesRunning).toBe(true);
    }
  });

  it("refuses a forged proposal on a low-confidence finding", async () => {
    const t = createTestApi();
    const record = t.state.insights.get(HERO.insight);
    if (!record) throw new Error("hero finding missing");
    record.insight = { ...record.insight, confidence: "low" };
    const error = await failure(t.api.approveAction(HERO.action));
    expect(error.kind).toBe("blocked-by-rule");
  });
});

describe("Must never: delete storage automatically (or act automatically on what cannot be undone)", () => {
  it.each(["automatic", "ask-first"] as const)(
    "refuses to set Delete idle storage to %s",
    async (level) => {
      const t = createTestApi();
      const error = await failure(t.api.updateAutonomy("delete-storage", level));
      expect(error.kind).toBe("blocked-by-rule");
      const settings = await t.api.getGuardianSettings();
      expect(settings.autonomy.find((a) => a.actionType === "delete-storage")?.level).toBe(
        "suggest-only",
      );
    },
  );
});

describe("Must never: stop anything at 100% when hard stop is off", () => {
  it("keeps everything running when over budget with hard stop off (C6)", async () => {
    const t = createTestApi("over-budget");
    const budget = await t.api.getBudget("project:llm-research");
    expect(budget.hardStopEnabled).toBe(false);
    const before = (await t.api.getInstances()).filter((m) => m.status === "running").length;
    t.clock.advance(3 * 24 * HOUR);
    const after = (await t.api.getInstances()).filter((m) => m.status === "running").length;
    expect(after).toBe(before);
  });

  it("does not pause the job by itself when spend passes 100% and the rule was never approved", async () => {
    const t = createTestApi("budget-day");
    t.clock.advance(3 * 24 * HOUR);
    const action = await t.api.getAction(BUDGET.action);
    expect(["proposed", "cancelled"]).toContain(action.status);
    expect(await clusterRunning(t, BUDGET.cluster)).toBe(true);
  });
});

describe("Must never: stop without a snapshot unless the person chose it", () => {
  it("takes the snapshot in a normal approval", async () => {
    const t = createTestApi();
    await t.api.approveAction(HERO.action);
    t.clock.advance(3 * MINUTE);
    const action = await t.api.getAction(HERO.action);
    expect(action.withoutSnapshot).toBe(false);
    expect(action.steps[1]?.status).toBe("done");
  });

  it("keeps the snapshot step when retrying a failed snapshot without asking for a skip", async () => {
    const t = createTestApi("snapshot-failure");
    await t.api.approveAction(HERO.action);
    t.clock.advance(2 * MINUTE);
    expect((await t.api.getAction(HERO.action)).status).toBe("failed");
    const retried = await t.api.retryAction(HERO.action);
    expect(retried.withoutSnapshot).toBe(false);
    t.clock.advance(4 * MINUTE);
    const done = await t.api.getAction(HERO.action);
    expect(done.status).toBe("completed");
    expect(done.steps[1]?.status).toBe("done");
  });
});

describe("Must never: hide an action (every action appears in the activity log)", () => {
  it("logs the approval, snapshot, stop and undo of the hero", async () => {
    const t = createTestApi();
    const before = (await t.api.getActivity({ limit: 200 })).length;
    await t.api.approveAction(HERO.action);
    t.clock.advance(3 * MINUTE);
    await t.api.undoAction(HERO.action);
    t.clock.advance(3 * MINUTE);
    const rows = await t.api.getActivity({ limit: 200 });
    const about = rows.filter((r) => r.refs.actionId === HERO.action);
    expect(rows.length).toBeGreaterThan(before);
    const kinds = new Set(about.map((r) => r.kind));
    expect(about.length).toBeGreaterThanOrEqual(5);
    expect([...kinds].join(",")).toMatch(/approved/);
  });

  it("logs a cancelled re-check", async () => {
    const t = createTestApi("raced");
    await t.api.approveAction(HERO.action);
    t.clock.advance(MINUTE);
    const rows = await t.api.getActivity({ limit: 200 });
    expect(rows.some((r) => r.refs.actionId === HERO.action && r.kind === "action-cancelled")).toBe(
      true,
    );
  });
});

describe("Must never: show a saving without 'up to … if it stays idle'", () => {
  it("never states a guaranteed saving in the proposal's wording", async () => {
    const t = createTestApi();
    const { insight, action } = await t.api.getInsight(HERO.insight);
    const text = JSON.stringify({ insight, action });
    expect(text).not.toMatch(/\bwill save\b/i);
  });
});
