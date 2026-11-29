/**
 * Everything the review panel is worked out from, and the facts about the
 * finding's machines that several parts of the panel share.
 */
import type {
  Action,
  AutonomySetting,
  Insight,
  Instance,
  InstanceMetric,
  ResourceReadings,
} from "@/api";

import { groupResources, resourceIdOf, type FleetResource } from "../../dashboard/model/fleet";
import { formatGpuModel } from "../../shared/format";

/** Who switched an action type to Automatic, and when, from the activity log (02.8). */
export type AutomaticRule = { by: string; at: string };

export type ReviewInput = {
  insight: Insight;
  /** The finding's action: its proposal, or the one that ran. null when there is none. */
  action: Action | null;
  instances: readonly Instance[];
  /** The resource's readings in 18 buckets over 48 hours, for the sparklines; null until read. */
  readings: ResourceReadings | null;
  /**
   * The newest reading of the finding's first machine: GPU use now, and the
   * last activity with who it came from. null until read.
   */
  latest: InstanceMetric | null;
  /** True while data is older than "Ignore data older than": approving is refused (A12). */
  stale: boolean;
  /** The age of the data in milliseconds, for the stale reason. */
  dataAgeMs: number;
  /** The person using the app: an owner who is someone else is notified (B15). */
  currentUser: string;
  /** The Snapshot & stop autonomy setting, for the automatic wording (02.8). */
  autonomy: AutonomySetting | null;
  automaticRule: AutomaticRule | null;
  now: number;
};

/** The facts about the finding's machines, as one resource. */
export type ResourceFacts = {
  /** The cluster id, or the instance id of a single machine: what `setProtected` and readings take. */
  id: string;
  name: string;
  owner: string;
  region: string;
  capacity: Instance["capacityType"];
  /** When reserved capacity's reservation ends; null for other capacity. */
  reservedUntil: string | null;
  machineCount: number;
  gpuCount: number;
  /** "H100". */
  gpuModel: string;
  /** Dollars per hour for all its GPUs. */
  costPerHour: number;
  scratchDiskGb: number;
  protected: boolean;
};

/** The finding's machines as one resource, or null when they are not in the instance list. */
export function resourceFacts(
  input: Pick<ReviewInput, "insight" | "instances">,
): ResourceFacts | null {
  const ids = new Set(input.insight.resourceIds);
  const machines = input.instances.filter((instance) => ids.has(instance.id));
  const first = machines[0];
  if (!first) return null;
  const resource = groupResources(machines)[0] as FleetResource;
  return {
    id: resourceIdOf(first),
    name: first.name,
    owner: first.owner,
    region: first.region,
    capacity: first.capacityType,
    reservedUntil: first.reservedUntil,
    machineCount: machines.length,
    gpuCount: resource.gpuCount,
    gpuModel: formatGpuModel(first.gpuType),
    costPerHour: resource.costPerHour,
    scratchDiskGb: machines.reduce((sum, m) => sum + m.scratchDiskUsedGb, 0),
    protected: resource.protected,
  };
}

/** The finding's machines: how many are stopped and how many run, and what the running ones cost. */
export function machineStates(input: Pick<ReviewInput, "insight" | "instances">) {
  const ids = new Set(input.insight.resourceIds);
  const machines = input.instances.filter((instance) => ids.has(instance.id));
  const running = machines.filter((instance) => instance.status === "running");
  return {
    total: machines.length,
    stopped: machines.filter((instance) => instance.status === "stopped").length,
    running: running.length,
    costPerHour: running.reduce((sum, m) => sum + m.gpuCount * m.pricePerGpuHour, 0),
  };
}

/**
 * GPU use since the machine's last activity, from the newest reading, or
 * null when no reading covers that time yet. Readings arrive per complete
 * 5-minute period, so right after a machine woke up there is none (02.14).
 */
export function gpuSinceLastActivity(latest: InstanceMetric | null): number | null {
  if (!latest?.lastActivityAt || latest.gpuUtilization === null) return null;
  return Date.parse(latest.timestamp) >= Date.parse(latest.lastActivityAt)
    ? latest.gpuUtilization
    : null;
}

/** "3 H100s", "1 H100". */
export function gpusPhrase(facts: Pick<ResourceFacts, "gpuCount" | "gpuModel">): string {
  return `${facts.gpuCount} ${facts.gpuModel}${facts.gpuCount === 1 ? "" : "s"}`;
}

/** The other running resources, most expensive first: what a stop leaves untouched. */
export function otherRunningResources(input: ReviewInput, facts: ResourceFacts): FleetResource[] {
  return groupResources(input.instances.filter((instance) => instance.status === "running"))
    .filter((resource) => resource.id !== facts.id)
    .sort((a, b) => b.costPerHour - a.costPerHour);
}

/** The step of a stop that stops the machines: the second to last, with or without a snapshot. */
export function stopStep(action: Action) {
  return action.steps[action.steps.length - 2];
}

/** When the machines stopped: the stop step's end, or the action's end. */
export function stoppedAt(action: Action): string | null {
  return stopStep(action)?.finishedAt ?? action.executedAt;
}
