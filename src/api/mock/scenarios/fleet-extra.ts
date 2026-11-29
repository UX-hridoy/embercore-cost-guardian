/**
 * Resources that some variants add to Monday's fleet: the quiet machines
 * Guardian watches (screen 01.8) and the reserved and spot capacity of
 * edge cases B13 and B14. Prices follow the Monday fleet; a reserved H100
 * is $2.40 an hour (screen 02.13: $172.80 unused in 24 hours) and a spot
 * H100 $1.65.
 */
import type { ResourceSpec } from "./fleet";
import { common, owner } from "./fleet";

export const EXTRA_RESOURCES = {
  /** 2 × A100, protected by Maya (screen 04.1). Idle for 6 hours (01.8). */
  stagingInference: {
    ids: ["inst_5d01", "inst_5d02"],
    clusterId: "clu_04",
    vramTotalGb: 80,
    facts: {
      ...common,
      name: "staging-inference",
      owner: owner.maya,
      gpuType: "A100-80GB",
      gpuCount: 1,
      capacityType: "on-demand",
      workloadType: "serving",
      jobState: "none",
      pricePerGpuHour: 1.55,
      startedAt: "2025-11-24T00:00:00Z",
      protected: true,
      protectedBy: "maya@acme.ai",
      tags: ["staging"],
    },
  },
  /** A serving endpoint, quiet overnight. */
  chatEndpoint: {
    ids: ["inst_6e01"],
    clusterId: null,
    vramTotalGb: 48,
    facts: {
      ...common,
      name: "chat-endpoint",
      owner: owner.ops,
      gpuType: "L40S",
      gpuCount: 1,
      capacityType: "on-demand",
      workloadType: "serving",
      jobState: "none",
      pricePerGpuHour: 1.19,
      startedAt: "2025-11-20T00:00:00Z",
      tags: ["serving"],
    },
  },
  /** Idle, with a job queued for it. */
  sweepRunner2: {
    ids: ["inst_7a02"],
    clusterId: null,
    vramTotalGb: 80,
    facts: {
      ...common,
      name: "sweep-runner-2",
      owner: owner.priya,
      gpuType: "A100-80GB",
      gpuCount: 1,
      capacityType: "on-demand",
      workloadType: "batch-job",
      jobState: "queued",
      /** The queued job is due at 09:00 ("Check again at 09:00", screen 01.8). */
      nextJobAt: "2025-11-24T09:00:00.000Z",
      pricePerGpuHour: 1.55,
      startedAt: "2025-11-23T20:00:00Z",
      tags: ["sweep"],
    },
  },
  /** 3 reserved H100s, prepaid, unused since they started (screen 02.13). */
  reservedPool1: {
    ids: ["inst_r101", "inst_r102", "inst_r103"],
    clusterId: "clu_05",
    vramTotalGb: 80,
    facts: {
      ...common,
      name: "reserved-pool-1",
      owner: owner.maya,
      gpuType: "H100",
      gpuCount: 1,
      capacityType: "reserved",
      workloadType: "training",
      jobState: "none",
      pricePerGpuHour: 2.4,
      startedAt: "2025-11-23T08:04:00Z",
      /** The reservation runs until March 2027 (screen 02.13: "reserved until Mar 2027"). */
      reservedUntil: "2027-03-01T00:00:00.000Z",
      tags: ["reserved"],
    },
  },
  /** One spot machine with 2 H100s, idle since Sunday evening. */
  sweepSpot1: {
    ids: ["inst_s201"],
    clusterId: null,
    vramTotalGb: 80,
    facts: {
      ...common,
      name: "sweep-spot-1",
      owner: owner.priya,
      gpuType: "H100",
      gpuCount: 2,
      capacityType: "spot",
      workloadType: "batch-job",
      jobState: "finished",
      pricePerGpuHour: 1.65,
      startedAt: "2025-11-23T14:00:00Z",
      tags: ["sweep"],
    },
  },
} satisfies Record<string, ResourceSpec>;
