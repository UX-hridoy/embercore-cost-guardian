import { createTestApi } from "./testing";

const MINUTE = 60_000;

describe("resource readings", () => {
  it("gives 72 readings, 40 minutes apart, over 48 hours, ending at 08:00", async () => {
    const { api } = createTestApi();
    const result = await api.getResourceReadings("clu_02");
    expect(result.stepMinutes).toBe(40);
    expect(result.readings).toHaveLength(72);
    expect(result.readings[0]?.timestamp).toBe("2025-11-22T08:00:00.000Z");
    expect(result.readings.at(-1)?.timestamp).toBe("2025-11-24T07:20:00.000Z");
  });

  it("shows the hero busy at about 91% until Sunday 08:10 and about 4% since", async () => {
    const { api } = createTestApi();
    const { readings } = await api.getResourceReadings("clu_02");
    const jobEnded = Date.UTC(2025, 10, 23, 8, 10);
    const before = readings.filter((r) => Date.parse(r.timestamp) + 40 * MINUTE <= jobEnded);
    const after = readings.filter((r) => Date.parse(r.timestamp) >= jobEnded);
    expect(
      before.every((r) => r.gpuUtilization !== null && Math.abs(r.gpuUtilization - 91) <= 4),
    ).toBe(true);
    expect(after.every((r) => r.gpuUtilization === 4)).toBe(true);
    expect(after.every((r) => r.networkMBps === 0.1)).toBe(true);
    // The 40 minutes in which the job ended are part busy, part idle.
    const mixed = readings.find((r) => r.timestamp === "2025-11-23T08:00:00.000Z");
    expect(mixed?.gpuUtilization).toBeGreaterThanOrEqual(25);
    expect(mixed?.gpuUtilization).toBeLessThanOrEqual(27);
  });

  it("bills each 40 minutes at $8.97 an hour: $5.98", async () => {
    const { api } = createTestApi();
    const { readings } = await api.getResourceReadings("clu_02");
    expect(readings.every((r) => r.costUsd === 5.98)).toBe(true);
  });

  it("is the same on every load", async () => {
    const first = await createTestApi().api.getResourceReadings("clu_02");
    const second = await createTestApi().api.getResourceReadings("clu_02");
    expect(second).toEqual(first);
  });

  it("gives 18 averaged readings for a sparkline with points: 18", async () => {
    const { api } = createTestApi();
    const result = await api.getResourceReadings("clu_02", { hours: 48, points: 18 });
    expect(result.stepMinutes).toBe(160);
    expect(result.readings).toHaveLength(18);
    expect(result.readings.at(-1)?.gpuUtilization).toBe(4);
    expect(result.readings[0]?.costUsd).toBe(23.92);
  });

  it("leaves gaps and bills nothing once the cluster is stopped", async () => {
    const { api, clock } = createTestApi();
    await api.approveAction("act_55");
    clock.advance(3 * 60 * MINUTE);
    const { readings } = await api.getResourceReadings("clu_02");
    const last = readings.at(-1);
    expect(last).toMatchObject({ gpuUtilization: null, networkMBps: null, costUsd: 0 });
  });

  it("reads a single machine by its instance id, and one machine's full metrics", async () => {
    const { api } = createTestApi();
    const evalRunner = await api.getResourceReadings("inst_e5a1");
    expect(evalRunner.readings.at(-1)?.gpuUtilization).toBeLessThan(10);
    expect(evalRunner.readings.at(-1)?.networkMBps).toBeGreaterThan(30);
    const metrics = await api.getInstanceMetrics("inst_7f3a", { hours: 48, points: 18 });
    expect(metrics.readings).toHaveLength(18);
    expect(metrics.readings.at(-1)).toMatchObject({
      gpuUtilization: 4,
      vramUsedGb: 1.2,
      cpuUtilization: 2,
      networkMBps: 0.1,
      vramTotalGb: 80,
      lastActivityAt: "2025-11-23T08:12:00.000Z",
      gpuProcesses: [],
    });
  });
});
