/**
 * The Idle Watchdog zone when there is no idle finding to pin: first use
 * (01.2, Guardian still gathering measurements) and all clear (01.4).
 */
import type { IdleTimelineChartProps } from "@/components/guardian/idle-timeline-chart/idle-timeline-chart";

import {
  formatClock,
  formatCount,
  formatDayTime,
  formatDuration,
  formatMoney,
  formatPercent,
  formatRelative,
} from "../../shared/format";
import type { DashboardData } from "./dashboard-data";
import { openIdleFindings, runningResources } from "./fleet";

const MINUTE = 60_000;

/**
 * How often the agent evaluates everything: every 5 minutes
 * (plan/agent-how-it-works.md, "Evaluate"). The data contract has no
 * "next check" field, so the all-clear chip counts from the last check.
 */
export const EVALUATE_EVERY_MS = 5 * MINUTE;

/** First use (01.2): what Guardian has measured so far, and when it can first call anything idle. */
export type LearningView = {
  headline: string;
  description: string;
  /** "Switched on by sam@acme.ai at 07:34". */
  switchedOn: string;
  watching: string;
  measured: string;
  firstCheck: string;
  meter: { value: number; label: string; valueText: string };
  axis: { start: string; now: string; end: string };
};

export function learningView(data: DashboardData): LearningView {
  const switchedOn = Date.parse(data.status.switchedOnAt);
  const firstCheck = Date.parse(data.status.firstCheckAt);
  const needed = firstCheck - switchedOn;
  const measured = Math.max(0, Math.min(needed, data.now - switchedOn));
  const gpus = runningResources(data.instances).reduce((sum, r) => sum + r.gpuCount, 0);
  const neededWords = formatCount(data.settings.idleRule.idleForHours, "hour");
  const by = data.status.switchedOnBy;
  return {
    headline: "Guardian is getting started",
    description: `It needs ${neededWords} of measurements before it can call anything idle.`,
    switchedOn: `Switched on${by ? ` by ${by}` : ""} at ${formatClock(switchedOn)}`,
    watching: formatCount(gpus, "GPU"),
    measured: formatDuration(measured),
    firstCheck: formatClock(firstCheck),
    meter: {
      value: needed > 0 ? (measured / needed) * 100 : 100,
      label: "Measurements so far",
      valueText: `${formatDuration(measured)} of ${neededWords} measured`,
    },
    axis: {
      start: formatClock(switchedOn),
      now: "Now",
      end: `${formatClock(firstCheck)} · First check`,
    },
  };
}

/** All clear (01.4): nothing is wasted. */
export type AllClearView = {
  headline: string;
  description: string;
  lastCheck: string;
  nextCheck: string;
  wastedNow: string;
  savedThisMonth: string;
  idleGpus: { value: string; suffix: string };
};

/**
 * The running resources Guardian watches because they started moments ago
 * (blocked by "just-started"), such as a cluster restarted by an undo.
 * They bill while Guardian waits to judge them, so the zone must not say
 * nothing is wasted (flows F3).
 */
function justStartedNames(data: DashboardData): string[] {
  const watched = data.insights.filter(
    (insight) =>
      insight.type === "idle" &&
      insight.status === "watching" &&
      insight.blockedBy === "just-started",
  );
  return runningResources(data.instances)
    .filter((resource) =>
      watched.some((insight) =>
        resource.instances.some((instance) => insight.resourceIds.includes(instance.id)),
      ),
    )
    .map((resource) => resource.name);
}

/** The zone's sentence: nothing wasted, or which resource Guardian is still watching after a start. */
function allClearDescription(data: DashboardData, gpus: number, watched: number): string {
  const started = justStartedNames(data);
  if (started.length > 0) {
    const one = started.length === 1;
    return `${started.join(" and ")} ${one ? "is" : "are"} running. ${one ? "It" : "They"} started recently, so Guardian is watching before calling ${one ? "it" : "them"} idle.`;
  }
  return watched === 0
    ? `All ${formatCount(gpus, "GPU")} are doing real work. Nothing is being wasted.`
    : `Nothing is being wasted. Guardian is watching ${formatCount(watched, "quiet resource")}.`;
}

export function allClearView(data: DashboardData): AllClearView {
  const gpus = runningResources(data.instances).reduce((sum, r) => sum + r.gpuCount, 0);
  const watched = data.insights.filter(
    (insight) => insight.type === "idle" && insight.status === "watching",
  ).length;
  const lastCheck = Date.parse(data.status.lastCheckAt);
  const wasted = openIdleFindings(data.insights).reduce((sum, i) => sum + i.costSoFar, 0);
  return {
    headline: "All clear",
    description: allClearDescription(data, gpus, watched),
    lastCheck: `Last check ${formatRelative(lastCheck, data.now, "short")}`,
    nextCheck: `next ${formatRelative(lastCheck + EVALUATE_EVERY_MS, data.now, "short")}`,
    wastedNow: formatMoney(wasted),
    savedThisMonth: formatMoney(data.budget.savedThisPeriod),
    idleGpus: { value: "0", suffix: `of ${gpus}` },
  };
}

/**
 * The whole fleet's GPU use over the last 48 hours, for the all-clear zone:
 * at each reading, the average over every running resource, weighted by
 * its GPUs. There is no idle marker, because nothing is idle.
 */
export function fleetTimelineView(
  data: DashboardData,
): Omit<IdleTimelineChartProps, "className"> | null {
  const resources = runningResources(data.instances).flatMap((resource) => {
    const readings = data.readings.get(resource.id);
    return readings ? [{ gpus: resource.gpuCount, readings: readings.readings }] : [];
  });
  const base = resources[0]?.readings;
  if (!base?.length) return null;

  const points = base.map((reading, index) => {
    let weighted = 0;
    let gpus = 0;
    for (const resource of resources) {
      const value = resource.readings[index]?.gpuUtilization;
      if (value === null || value === undefined) continue;
      weighted += value * resource.gpus;
      gpus += resource.gpus;
    }
    const value = gpus > 0 ? weighted / gpus : null;
    return {
      time: Date.parse(reading.timestamp),
      value,
      when: formatDayTime(reading.timestamp),
      valueText: value === null ? "No reading" : `GPU use ${formatPercent(value)}`,
    };
  });
  const values = points.flatMap((point) => (point.value === null ? [] : [point.value]));
  const average = values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : 0;
  const gpus = resources.reduce((sum, resource) => sum + resource.gpus, 0);
  const start = points[0]?.time ?? data.now;
  return {
    points,
    start,
    end: data.now,
    startLabel: formatDayTime(start),
    endLabel: "Now",
    label: `GPU use of all ${formatCount(gpus, "GPU")}, last 48 hours`,
    summary: `Working for the last 48 hours, at ${formatPercent(average)} GPU use on average.`,
  };
}
