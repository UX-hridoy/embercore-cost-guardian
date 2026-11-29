/**
 * The 12 machines of project llm-research, in 4 resources, as the
 * dashboard's cluster list shows them (screen 01.1): 3 + 4 + 4 + 1 GPUs,
 * $8.97 + $15.92 + $4.76 + $1.55 = $31.20 an hour.
 *
 * Each machine has one GPU, so "Stop the 3 instances" stops 3 GPUs.
 */
import type { GpuProcess, Instance } from "../../schemas";
import type { InstanceRecord, ProfileSegment, RunningInterval } from "../state";
import { PERIOD_START } from "./timeline";

/** What a machine is doing: one behavior segment without its start time. */
export type Behavior = Omit<ProfileSegment, "from">;

/** A training job at full use. */
export const TRAINING: Behavior = {
  gpu: 91,
  vramGb: 61,
  cpu: 72,
  networkMBps: 40,
  powerWatts: 650,
  processes: [{ name: "python train.py", vramGb: 61 }],
};

/** A machine with nothing to do: the hero's readings after its job ended (screen 02.1). */
export const IDLE: Behavior = {
  gpu: 4,
  vramGb: 1.2,
  cpu: 2,
  networkMBps: 0.1,
  powerWatts: 68,
  processes: [],
};

/** Little GPU use, but CPU and network working hard (screen 02.10, edge case A3). */
export const PREPARING_DATA: Behavior = {
  gpu: 6,
  vramGb: 62,
  cpu: 74,
  networkMBps: 38,
  powerWatts: 120,
  processes: [{ name: "python prepare_data.py", vramGb: 62 } satisfies GpuProcess],
};

/** One resource of the fleet. */
export type ResourceSpec = {
  /** Ids of its machines; the first one alone is used for a single machine. */
  ids: string[];
  clusterId: string | null;
  /** `nextJobAt` and `reservedUntil` may be left out: null. */
  facts: Omit<Instance, "id" | "clusterId" | "status" | "nextJobAt" | "reservedUntil"> &
    Partial<Pick<Instance, "nextJobAt" | "reservedUntil">>;
  vramTotalGb: number;
};

export const owner = {
  maya: "maya@acme.ai",
  priya: "priya@acme.ai",
  ops: "ops@acme.ai",
  dev: "dev@acme.ai",
};

export const common = {
  project: "llm-research",
  region: "us-east",
  guestAgent: true,
  scratchDiskUsedGb: 0,
  checkpointPath: null,
  lastCheckpointAt: null,
  protected: false,
  protectedBy: null,
} as const;

/** The four resources and their facts. Start times follow the build log's hours. */
export const RESOURCES = {
  trainingCluster2: {
    ids: ["inst_7f3a", "inst_7f3b", "inst_7f3c"],
    clusterId: "clu_02",
    vramTotalGb: 80,
    facts: {
      ...common,
      name: "training-cluster-2",
      owner: owner.maya,
      gpuType: "H100",
      gpuCount: 1,
      capacityType: "on-demand",
      workloadType: "training",
      jobState: "finished",
      pricePerGpuHour: 2.99,
      startedAt: "2025-11-10T04:08:00Z",
      tags: ["fine-tune"],
    },
  },
  finetuneLlama: {
    ids: ["inst_9b10", "inst_9b11", "inst_9b12", "inst_9b13"],
    clusterId: "clu_03",
    vramTotalGb: 141,
    facts: {
      ...common,
      name: "finetune-llama-70b",
      owner: owner.priya,
      gpuType: "H200",
      gpuCount: 1,
      capacityType: "on-demand",
      workloadType: "training",
      jobState: "running",
      // Saved where Guardian can see it (screen 03.1: "saved 12 min ago").
      checkpointPath: "/checkpoints/finetune-llama-70b",
      lastCheckpointAt: "2025-11-24T07:52:00Z",
      pricePerGpuHour: 3.98,
      startedAt: "2025-11-20T00:00:00Z",
      tags: ["fine-tune"],
    },
  },
  prodInference: {
    ids: ["inst_4c20", "inst_4c21", "inst_4c22", "inst_4c23"],
    clusterId: "clu_01",
    vramTotalGb: 48,
    facts: {
      ...common,
      name: "prod-inference",
      owner: owner.ops,
      gpuType: "L40S",
      gpuCount: 1,
      capacityType: "on-demand",
      workloadType: "serving",
      jobState: "none",
      pricePerGpuHour: 1.19,
      startedAt: "2025-11-01T00:00:00Z",
      protected: true,
      protectedBy: "sam@acme.ai",
      tags: ["production"],
    },
  },
  evalRunner: {
    ids: ["inst_e5a1"],
    clusterId: null,
    vramTotalGb: 80,
    facts: {
      ...common,
      name: "eval-runner",
      owner: owner.dev,
      gpuType: "A100-80GB",
      gpuCount: 1,
      capacityType: "on-demand",
      workloadType: "batch-job",
      jobState: "running",
      pricePerGpuHour: 1.55,
      startedAt: "2025-11-01T00:00:00Z",
      tags: ["eval"],
    },
  },
} satisfies Record<string, ResourceSpec>;

export type ResourceKey = keyof typeof RESOURCES;

/** What a scenario says about one resource. */
export type ResourcePlan = {
  /** Behavior segments after the first; the first behavior covers everything earlier. */
  behavior: Behavior;
  changes?: { from: number; behavior: Behavior }[];
  lastActivityAt: number | null;
  /** What that last activity was and who it came from. Left out: unknown. */
  lastActivity?: InstanceRecord["lastActivity"];
  /** Overrides to the facts, e.g. a different job state. */
  facts?: Partial<Instance>;
  busyFrom?: number | null;
  /** When it was running and billed. Left out: from its start time until now and on. */
  running?: RunningInterval[];
};

/** Builds the machine records of one resource. */
export function buildResource(key: ResourceKey, plan: ResourcePlan): InstanceRecord[] {
  return buildMachines(RESOURCES[key], plan);
}

/** Builds the machine records of any resource. All run from their start time unless told otherwise. */
export function buildMachines(spec: ResourceSpec, plan: ResourcePlan): InstanceRecord[] {
  const profile: ProfileSegment[] = [
    { from: PERIOD_START, ...plan.behavior },
    ...(plan.changes ?? []).map((change) => ({ from: change.from, ...change.behavior })),
  ];
  return spec.ids.map((id) => {
    const instance: Instance = {
      nextJobAt: null,
      reservedUntil: null,
      ...spec.facts,
      ...plan.facts,
      tags: [...(plan.facts?.tags ?? spec.facts.tags)],
      id,
      clusterId: spec.clusterId,
      status: "running",
    };
    return {
      instance,
      vramTotalGb: spec.vramTotalGb,
      profile: profile.map((segment) => ({ ...segment })),
      lastActivityAt: plan.lastActivityAt,
      lastActivity: plan.lastActivity ? { ...plan.lastActivity } : null,
      busyFrom: plan.busyFrom ?? null,
      stoppedBy: null,
      running: (plan.running ?? [{ from: Date.parse(instance.startedAt), to: null }]).map(
        (interval) => ({ ...interval }),
      ),
    };
  });
}

/** The resource id the readings use: the cluster id, or the machine id for a single machine. */
export function resourceIdOf(key: ResourceKey | ResourceSpec): string {
  const spec: ResourceSpec = typeof key === "string" ? RESOURCES[key] : key;
  return spec.clusterId ?? spec.ids[0] ?? "";
}
