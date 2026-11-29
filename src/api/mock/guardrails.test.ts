import { ApiError } from "../errors";
import { createTestApi } from "./testing";

/**
 * Phase 4c: Guardian status (contract section 8a), the idle-rule settings
 * and how they change the agent, and the queued job's next start
 * (screens 01.5, 01.6, 01.7, 01.8, 04.1).
 */
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const DAY = 24 * 60 * MINUTE;
const iso = (time: number) => new Date(time).toISOString();

async function failure(call: Promise<unknown>): Promise<ApiError> {
  try {
    await call;
  } catch (error) {
    if (error instanceof ApiError) return error;
    throw error;
  }
  throw new Error("Expected the call to fail");
}

describe("Guardian status (contract section 8a)", () => {
  it("is live on Monday, with data and the last check as new as now", async () => {
    const { api, clock } = createTestApi();
    clock.advance(3 * MINUTE);
    expect(await api.getGuardianStatus()).toEqual({
      state: "live",
      dataUpdatedAt: iso(clock.now()),
      lastCheckAt: iso(clock.now()),
      switchedOnAt: "2025-09-01T09:00:00.000Z",
      switchedOnBy: "sam@acme.ai",
      firstCheckAt: "2025-09-01T11:00:00.000Z",
    });
  });

  it("says when Guardian was switched on, and when its first check is due (first-use)", async () => {
    const { api } = createTestApi("first-use");
    expect(await api.getGuardianStatus()).toMatchObject({
      state: "live",
      switchedOnAt: "2025-11-24T07:34:00.000Z",
      switchedOnBy: "sam@acme.ai",
      firstCheckAt: "2025-11-24T09:34:00.000Z",
    });
    expect(await api.getInsights()).toEqual([]);
  });

  it("is stale in stale-data: the newest data arrived 12 minutes before the start, and ages", async () => {
    const { api, clock, state } = createTestApi("stale-data");
    const status = await api.getGuardianStatus();
    expect(status).toMatchObject({
      state: "stale",
      dataUpdatedAt: iso(state.startedAt - 12 * MINUTE),
      lastCheckAt: iso(state.startedAt - 12 * MINUTE),
    });
    clock.advance(3 * MINUTE);
    const error = await failure(api.approveAction("act_55"));
    expect(error.message).toBe("Data is 15 minutes old. Guardian won’t act until it is fresh.");
  });

  it("is paused in paused, its last check at the pause, 07:14", async () => {
    const { api } = createTestApi("paused");
    expect(await api.getGuardianStatus()).toMatchObject({
      state: "paused",
      lastCheckAt: "2025-11-24T07:14:00.000Z",
    });
  });

  it("fails like every read in load-error, so the screen shows offline", async () => {
    const { api } = createTestApi("load-error");
    expect((await failure(api.getGuardianStatus())).kind).toBe("network");
  });
});

describe("the idle rule's options (contract section 8a)", () => {
  it.each([
    { idleForHours: 1 },
    { idleForHours: 4 },
    { idleForHours: 8 },
    { muteDays: 1 },
    { muteDays: 30 },
    { staleAfterMinutes: 2 },
    { staleAfterMinutes: 5 },
  ] as const)("accepts %o", async (idleRule) => {
    const { api } = createTestApi();
    const settings = await api.updateGuardianSettings({ idleRule });
    expect(settings.idleRule).toMatchObject(idleRule);
  });

  it.each([
    { idleForHours: 3 },
    { muteDays: 2 },
    // Never looser than the agent's 10-minute rule (decision 77).
    { staleAfterMinutes: 15 },
    { staleAfterMinutes: 30 },
  ])("refuses %o", async (idleRule) => {
    const { api } = createTestApi();
    const error = await failure(
      api.updateGuardianSettings({ idleRule: idleRule as unknown as { muteDays: 7 } }),
    );
    expect(error.kind).toBe("invalid-request");
  });

  it("mutes a dismissed resource for the set days", async () => {
    const { api, clock } = createTestApi();
    await api.updateGuardianSettings({ idleRule: { muteDays: 14 } });
    const muted = await api.dismissInsight("ins_19c", "actually-busy");
    expect(muted.mutedUntil).toBe(iso(clock.now() + 14 * DAY));
    expect((await api.getActivity())[0]).toMatchObject({
      message: "Sam dismissed: actually busy",
      detail: "training-cluster-2 · muted for 14 days",
    });
  });

  it("counts data as stale after the set minutes", async () => {
    const monday = createTestApi();
    monday.state.dataUpdatedAt = monday.clock.now() - 3 * MINUTE;
    expect((await monday.api.getGuardianStatus()).state).toBe("live");
    await monday.api.updateGuardianSettings({ idleRule: { staleAfterMinutes: 2 } });
    expect((await monday.api.getGuardianStatus()).state).toBe("stale");
    const error = await failure(monday.api.approveAction("act_55"));
    expect(error.message).toBe("Data is 3 minutes old. Guardian won’t act until it is fresh.");

    // The strictest choice still never lets 12-minute-old data through (stale-data).
    const stale = createTestApi("stale-data");
    await stale.api.updateGuardianSettings({ idleRule: { staleAfterMinutes: 10 } });
    expect((await stale.api.getGuardianStatus()).state).toBe("stale");
  });
});

describe("the queued job (screen 01.8)", () => {
  it("gives sweep-runner-2 its next job at 09:00, and nothing else one", async () => {
    const { api } = createTestApi("blocked-findings");
    const instances = await api.getInstances();
    expect(instances.find((i) => i.name === "sweep-runner-2")?.nextJobAt).toBe(
      "2025-11-24T09:00:00.000Z",
    );
    expect(instances.filter((i) => i.nextJobAt !== null)).toHaveLength(1);
  });
});

describe("staging-inference on Monday (screen 04.1)", () => {
  it("is protected and stopped, so Monday's spend and burn rate do not change", async () => {
    const { api } = createTestApi();
    const budget = await api.getBudget("project:llm-research");
    expect(budget.spentToDate).toBe(8240);
    expect(budget.burnRatePerHour).toBe(31.2);
    expect(budget.spendByResource.map((entry) => entry.resourceId)).toEqual([
      "clu_02",
      "clu_01",
      "clu_03",
      "inst_e5a1",
    ]);
  });

  it("stays running in blocked-findings, as built there", async () => {
    const { api } = createTestApi("blocked-findings");
    const staging = (await api.getInstances()).filter((i) => i.name === "staging-inference");
    expect(staging.map((i) => i.status)).toEqual(["running", "running"]);
  });
});
