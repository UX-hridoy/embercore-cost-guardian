import { ApiError } from "../../errors";
import { agreeingSignals } from "../../derive";
import { createTestApi } from "../testing";

/** The review panel and dashboard states each scenario must produce. */

async function failure(call: Promise<unknown>): Promise<ApiError> {
  try {
    await call;
  } catch (error) {
    if (error instanceof ApiError) return error;
    throw error;
  }
  throw new Error("Expected the call to fail");
}

describe("medium-confidence (A2, screen 02.9)", () => {
  it("proposes at Medium, 4 of 5 signals, naming the network", async () => {
    const { api } = createTestApi("medium-confidence");
    const { insight, action } = await api.getInsight("ins_19c");
    expect(insight).toMatchObject({
      confidence: "medium",
      confidenceReason: "Network is not quiet: 4.2 MB/s",
      status: "open",
    });
    expect(agreeingSignals(insight)).toBe(4);
    expect(insight.evidence.find((s) => s.signal === "network")).toMatchObject({
      value: 4.2,
      passes: false,
    });
    expect(action?.status).toBe("proposed");
    const last = (await api.getResourceReadings("clu_02")).readings.at(-1);
    // The readings wobble a little around 4.2, like a real sensor.
    expect(last?.networkMBps).toBeGreaterThan(3.7);
    expect(last?.networkMBps).toBeLessThan(4.7);
  });
});

describe("limited-signals (A11, screen 02.11)", () => {
  it("caps at Medium and marks last activity unavailable", async () => {
    const { api } = createTestApi("limited-signals");
    const { insight, action } = await api.getInsight("ins_19c");
    expect(insight).toMatchObject({ confidence: "medium", limitedSignals: true });
    expect(insight.evidence.find((s) => s.signal === "last-activity")).toMatchObject({
      at: null,
      passes: null,
    });
    expect(agreeingSignals(insight)).toBe(4);
    expect(action?.status).toBe("proposed");
    const metrics = await api.getInstanceMetrics("inst_7f3a");
    expect(metrics.readings.at(-1)?.gpuProcesses).toBeNull();
  });
});

describe("scratch-disk (B7, screen 02.12)", () => {
  it("lists the 340 GB under what a stop loses", async () => {
    const { api } = createTestApi("scratch-disk");
    const { action } = await api.getInsight("ins_19c");
    expect(action?.lostOnStop).toEqual([
      "Programs running in memory",
      "340 GB on the scratch disk",
    ]);
    const instances = await api.getInstances();
    expect(instances.find((i) => i.id === "inst_7f3a")?.scratchDiskUsedGb).toBe(340);
  });
});

describe("stale-data (A12, screen 01.5)", () => {
  it("keeps the proposal but refuses to approve it with the staleness reason", async () => {
    const { api } = createTestApi("stale-data");
    const { action } = await api.getInsight("ins_19c");
    expect(action?.status).toBe("proposed");
    const error = await failure(api.approveAction("act_55"));
    expect(error).toMatchObject({
      kind: "blocked-by-rule",
      message: "Data is 12 minutes old. Guardian won’t act until it is fresh.",
    });
  });

  it("ends the readings 12 minutes back", async () => {
    const fresh = await createTestApi().api.getResourceReadings("clu_02", {
      hours: 48,
      points: 288,
    });
    const stale = await createTestApi("stale-data").api.getResourceReadings("clu_02", {
      hours: 48,
      points: 288,
    });
    const end = (series: typeof fresh) => Date.parse(series.readings.at(-1)!.timestamp);
    expect(end(fresh) - end(stale)).toBe(10 * 60_000);
  });
});

describe("blocked-findings (A4, A5, A6, A8, A17; screen 01.8)", () => {
  it("watches five findings, each with its reason and no proposal", async () => {
    const { api } = createTestApi("blocked-findings");
    const watching = await api.getInsights({ status: ["watching"] });
    const rows = Object.fromEntries(
      watching.map((i) => [i.headline, [i.blockedBy, i.confidence, i.proposedActionId]]),
    );
    expect(rows).toEqual({
      "Protected and idle for 6 h": ["protected", "high", null],
      "Quiet overnight": ["serving", "medium", null],
      "Waiting for a queued job": ["job-queued", "high", null],
      "2 of 4 nodes are quiet": ["partial-cluster", "low", null],
      "Low GPU use, but the network is busy": ["recent-activity", "low", null],
    });
    const open = await api.getInsights({ status: ["open"] });
    expect(open.map((i) => i.id).sort()).toEqual(["ins_19c", "ins_20a"]);
  });

  it("bills the added machines, so the budget follows its own fleet", async () => {
    const { api } = createTestApi("blocked-findings");
    const budget = await api.getBudget("project:llm-research");
    // $31.20 + staging-inference $3.10 + chat-endpoint $1.19 + sweep-runner-2 $1.55.
    expect(budget.burnRatePerHour).toBe(37.04);
    expect(budget.spentToDate).toBe(8407.55);
    expect(budget.forecastLimitReachedAt).toBe("2025-11-26T03:00:00.000Z");
  });

  it("refuses to approve anything on a protected resource", async () => {
    const { api } = createTestApi("blocked-findings");
    const { action } = await api.getInsight("ins_41a");
    expect(action).toBeNull();
  });
});

describe("reserved-and-spot (B13, B14; screen 02.13)", () => {
  it("reports unused reserved capacity with no saving and no proposal", async () => {
    const { api } = createTestApi("reserved-and-spot");
    const { insight, action } = await api.getInsight("ins_51r");
    expect(insight).toMatchObject({
      type: "unused-commitment",
      headline: "3 reserved H100s are unused",
      savingsPerDay: 0,
      costSoFar: 172.8,
      proposedActionId: null,
    });
    expect(action).toBeNull();
  });

  it("proposes stopping the idle spot machine; its capacity type carries the caution", async () => {
    const { api } = createTestApi("reserved-and-spot");
    const { insight, action } = await api.getInsight("ins_52s");
    expect(insight).toMatchObject({ type: "idle", confidence: "high", savingsPerDay: 79 });
    expect(action?.steps[2]?.label).toBe("Stop the instance");
    const spot = (await api.getInstances()).find((i) => i.id === "inst_s201");
    expect(spot).toMatchObject({ capacityType: "spot", gpuCount: 2 });
  });

  it("says until when the capacity is reserved, and which job is queued (5d)", async () => {
    const { api } = createTestApi("reserved-and-spot");
    const instances = await api.getInstances();
    expect(instances.find((i) => i.id === "inst_r101")?.reservedUntil).toBe(
      "2027-03-01T00:00:00.000Z",
    );
    expect(instances.find((i) => i.id === "inst_s201")?.reservedUntil).toBeNull();
    expect(instances.find((i) => i.name === "sweep-runner-2")).toMatchObject({
      jobState: "queued",
      nextJobAt: "2025-11-24T09:00:00.000Z",
    });
  });
});

describe("the last activity on a machine (contract section 2, 5d)", () => {
  it("is Maya's API call on Sunday at 08:12 for Monday's hero", async () => {
    const { api } = createTestApi();
    const metrics = await api.getInstanceMetrics("inst_7f3a", { hours: 1 });
    expect(metrics.readings.at(-1)).toMatchObject({
      lastActivityAt: "2025-11-23T08:12:00.000Z",
      lastActivityKind: "api-call",
      lastActivityBy: "maya@acme.ai",
    });
  });

  it("is unknown where the data does not say", async () => {
    const { api } = createTestApi();
    const instances = await api.getInstances();
    const evalRunner = instances.find((i) => i.name === "eval-runner");
    const metrics = await api.getInstanceMetrics(evalRunner?.id ?? "", { hours: 1 });
    expect(metrics.readings.at(-1)).toMatchObject({ lastActivityKind: null, lastActivityBy: null });
  });
});

describe("paused (D4, screen 01.6)", () => {
  it("is paused by Sam at 07:14, with Monday's findings still there", async () => {
    const { api } = createTestApi("paused");
    expect(await api.getGuardianSettings()).toMatchObject({
      paused: true,
      pausedBy: "sam@acme.ai",
      pausedAt: "2025-11-24T07:14:00.000Z",
    });
    expect(await api.getInsights({ status: ["open"] })).toHaveLength(2);
  });
});
