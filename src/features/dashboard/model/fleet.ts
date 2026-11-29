/**
 * The fleet: running machines grouped into resources. Idle is judged per
 * cluster (contract 2a), so a cluster is one resource and a machine
 * outside any cluster is a resource of its own.
 */
import type { Insight, Instance, ResourceReadings } from "@/api";

export type FleetResource = {
  /** The cluster id, or the instance id of a single machine. */
  id: string;
  name: string;
  gpuType: Instance["gpuType"];
  gpuCount: number;
  /** Dollars per hour for all its GPUs. */
  costPerHour: number;
  protected: boolean;
  startedAt: string;
  instances: Instance[];
};

/** The resource id of a machine: its cluster, or itself. */
export const resourceIdOf = (instance: Instance) => instance.clusterId ?? instance.id;

/** Every resource with at least one machine in `instances`, in first-seen order. */
export function groupResources(instances: readonly Instance[]): FleetResource[] {
  const groups = new Map<string, Instance[]>();
  for (const instance of instances) {
    const id = resourceIdOf(instance);
    groups.set(id, [...(groups.get(id) ?? []), instance]);
  }
  return [...groups].map(([id, members]) => {
    const first = members[0] as Instance;
    return {
      id,
      name: first.name,
      gpuType: first.gpuType,
      gpuCount: members.reduce((sum, m) => sum + m.gpuCount, 0),
      costPerHour: members.reduce((sum, m) => sum + m.gpuCount * m.pricePerGpuHour, 0),
      protected: members.some((m) => m.protected),
      startedAt: first.startedAt,
      instances: members,
    };
  });
}

/** The resources that are running now: what Guardian watches and what bills. */
export function runningResources(instances: readonly Instance[]): FleetResource[] {
  return groupResources(instances.filter((instance) => instance.status === "running"));
}

/** Open idle findings: wasting money now. */
export function openIdleFindings(insights: readonly Insight[]): Insight[] {
  return insights.filter((insight) => insight.type === "idle" && insight.status === "open");
}

/**
 * The idle finding pinned to the Idle Watchdog zone: the open one that has
 * wasted the most so far.
 */
export function topIdleFinding(insights: readonly Insight[]): Insight | null {
  return [...openIdleFindings(insights)].sort((a, b) => b.costSoFar - a.costSoFar)[0] ?? null;
}

/** The open budget finding that proposes a pause rule, if any. */
export function openBudgetProposal(insights: readonly Insight[]): Insight | null {
  return (
    insights.find(
      (insight) =>
        insight.type === "budget-forecast" &&
        insight.status === "open" &&
        insight.proposedActionId !== null,
    ) ?? null
  );
}

/** The open idle finding about a resource, if any. */
export function idleFindingFor(resource: FleetResource, insights: readonly Insight[]) {
  const ids = new Set(resource.instances.map((instance) => instance.id));
  return openIdleFindings(insights).find((insight) =>
    insight.resourceIds.some((id) => ids.has(id)),
  );
}

/** The running machines that open idle findings are about. */
export function idleInstances(instances: readonly Instance[], insights: readonly Insight[]) {
  const ids = new Set(openIdleFindings(insights).flatMap((insight) => insight.resourceIds));
  return instances.filter((instance) => instance.status === "running" && ids.has(instance.id));
}

/** The newest GPU use of a resource, 0 to 100, or null when no reading has arrived. */
export function latestGpuUse(readings: ResourceReadings | undefined): number | null {
  const values = readings?.readings ?? [];
  for (let index = values.length - 1; index >= 0; index -= 1) {
    const value = values[index]?.gpuUtilization;
    if (value !== null && value !== undefined) return value;
  }
  return null;
}

/** GPU use from which a working resource is called busy rather than steady. */
export const BUSY_FROM_PERCENT = 75;

/** The one word for a working resource: "busy" or "steady". */
export function activityWord(gpuUse: number | null): "busy" | "steady" {
  return gpuUse !== null && gpuUse >= BUSY_FROM_PERCENT ? "busy" : "steady";
}
