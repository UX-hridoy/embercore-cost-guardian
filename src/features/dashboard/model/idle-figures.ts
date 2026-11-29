/**
 * What the Idle Watchdog zone shows (Figma 01.1, left card): the pinned
 * idle finding, its 48-hour timeline, the cluster list and the footer.
 */
import { agreeingSignals, type Instance, type ResourceReadings } from "@/api";
import type { IdleTimelineChartProps } from "@/components/guardian/idle-timeline-chart/idle-timeline-chart";

import {
  formatClock,
  formatCount,
  formatDayTime,
  formatDuration,
  formatFirstName,
  formatGpuModel,
  formatMoney,
  formatPercent,
  formatRate,
  formatWeekday,
} from "../../shared/format";
import type { DashboardData } from "./dashboard-data";
import {
  activityWord,
  idleFindingFor,
  idleInstances,
  latestGpuUse,
  runningResources,
  type FleetResource,
} from "./fleet";

export type IdleFindingView = {
  insightId: string;
  headline: string;
  description: string;
  owner: { email: string; initial: string };
  region: string;
  capacity: string;
  wastedSoFar: string;
  savesPerDay: string;
  confidence: { value: string; suffix: string };
  /** The calm line beside the buttons, or null when there is nothing to promise. */
  reassurance: string | null;
  /** True when Guardian has proposed an action to review. */
  canReview: boolean;
};

export type ClusterRowView = {
  id: string;
  title: string;
  subtitle: string;
  share: string;
  cost: string;
  utilization: number[];
  tone: "default" | "wasted";
};

export type IdleFooterView = { watching: string; idleNow: string; protected: string };

const capitalize = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/** The pinned finding, worded for the zone's top. */
export function idleFindingView(data: DashboardData): IdleFindingView | null {
  if (!data.topIdle) return null;
  const { insight, action } = data.topIdle;
  const machine = data.instances.find((instance) => instance.id === insight.resourceIds[0]);
  if (!machine) return null;
  const since = insight.idleSince;
  return {
    insightId: insight.id,
    headline: insight.headline,
    description: since
      ? `${machine.name} finished its job on ${formatWeekday(since)} at ${formatClock(since)} and has done nothing since.`
      : insight.confidenceReason,
    owner: { email: machine.owner, initial: formatFirstName(machine.owner).charAt(0) },
    region: machine.region,
    capacity: machine.capacityType,
    wastedSoFar: formatMoney(insight.costSoFar),
    savesPerDay: formatMoney(insight.savingsPerDay),
    confidence: {
      value: insight.confidence ? capitalize(insight.confidence) : "—",
      suffix: `· ${agreeingSignals(insight)} of 5 signals`,
    },
    reassurance:
      action?.type === "snapshot-and-stop" && action.restartable
        ? "Restartable, snapshot first."
        : action?.restartable
          ? "Restartable."
          : null,
    canReview: insight.proposedActionId !== null,
  };
}

/** The Idle Timeline's points and words for the pinned finding's resource. */
export function idleTimelineView(
  data: DashboardData,
): Omit<IdleTimelineChartProps, "className"> | null {
  const insight = data.topIdle?.insight;
  if (!insight) return null;
  const resource = resourceOfInstance(data, insight.resourceIds[0]);
  const readings: ResourceReadings | undefined = resource
    ? data.readings.get(resource.id)
    : undefined;
  const first = readings?.readings[0];
  if (!resource || !readings || !first) return null;

  const idleSince = insight.idleSince ? Date.parse(insight.idleSince) : undefined;
  const idleFor = idleSince === undefined ? null : formatDuration(data.now - idleSince);
  const start = Date.parse(first.timestamp);

  return {
    points: readings.readings.map((reading) => ({
      time: Date.parse(reading.timestamp),
      value: reading.gpuUtilization,
      when: formatDayTime(reading.timestamp),
      valueText:
        reading.gpuUtilization === null
          ? "No reading"
          : `GPU use ${formatPercent(reading.gpuUtilization)}`,
      detail:
        reading.costUsd === null
          ? undefined
          : `Billed ${formatMoney(reading.costUsd)} in ${formatDuration(readings.stepMinutes * 60_000)}`,
    })),
    start,
    end: data.now,
    idleSince,
    markerLabel: idleSince === undefined ? undefined : `Job ended · ${formatDayTime(idleSince)}`,
    idleLabel: idleFor ? `Idle and billed · ${idleFor}` : undefined,
    startLabel: formatDayTime(start),
    endLabel: "Now",
    label: `GPU use of ${resource.name}, last 48 hours`,
    summary:
      idleSince === undefined
        ? `GPU use of ${resource.name} over the last 48 hours.`
        : `Busy until ${formatWeekday(idleSince)} ${formatClock(idleSince)}, idle for ${idleFor} since.`,
  };
}

function resourceOfInstance(data: DashboardData, instanceId: string | undefined) {
  return runningResources(data.instances).find((resource) =>
    resource.instances.some((instance: Instance) => instance.id === instanceId),
  );
}

/** One row per running resource: idle ones first, then by cost per hour. */
export function clusterRows(data: DashboardData): ClusterRowView[] {
  const rows = runningResources(data.instances).map((resource) => {
    const finding = idleFindingFor(resource, data.insights);
    const gpuUse = latestGpuUse(data.readings.get(resource.id));
    return {
      resource,
      finding,
      gpuUse,
      row: clusterRow(resource, finding?.idleSince, gpuUse, data.now),
    };
  });
  return rows
    .sort(
      (a, b) =>
        Number(!!b.finding) - Number(!!a.finding) ||
        b.resource.costPerHour - a.resource.costPerHour,
    )
    .map(({ row }) => row);
}

function clusterRow(
  resource: FleetResource,
  idleSince: string | null | undefined,
  gpuUse: number | null,
  now: number,
): ClusterRowView {
  const isIdle = idleSince !== undefined;
  const state = isIdle
    ? idleSince
      ? `idle ${formatDuration(now - Date.parse(idleSince))}`
      : "idle"
    : resource.protected
      ? "protected"
      : activityWord(gpuUse);
  return {
    id: resource.id,
    title: resource.name,
    subtitle: `${resource.gpuCount} × ${formatGpuModel(resource.gpuType)} · ${state}`,
    share: gpuUse === null ? "—" : formatPercent(gpuUse),
    cost: formatRate(resource.costPerHour, "hr"),
    utilization: Array.from({ length: resource.gpuCount }, () => gpuUse ?? 0),
    tone: isIdle ? "wasted" : "default",
  };
}

/** The three facts under the cluster list. */
export function idleFooter(data: DashboardData): IdleFooterView {
  const resources = runningResources(data.instances);
  const gpus = resources.reduce((sum, resource) => sum + resource.gpuCount, 0);
  const idleGpus = idleInstances(data.instances, data.insights).reduce(
    (sum, instance) => sum + instance.gpuCount,
    0,
  );
  const protectedNames = resources.filter((r) => r.protected).map((r) => r.name);
  return {
    watching: `${formatCount(gpus, "GPU")} · ${formatCount(resources.length, "cluster")}`,
    idleNow: formatCount(idleGpus, "GPU"),
    protected: protectedNames.length ? protectedNames.join(", ") : "None",
  };
}
