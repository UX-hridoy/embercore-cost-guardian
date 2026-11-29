/**
 * Edge case C12, "Stopping idle GPUs would also fix the forecast" (01.10,
 * "Idle fix would help"): where the budget forecast would land if the idle
 * resources Guardian proposes to stop were stopped now. The two zones
 * connect: the waste on the left moves the date on the right.
 */
import type { BudgetWithLimit } from "@/api";

import { formatCount, formatDayName, formatWholeMoney } from "../../shared/format";
import type { DashboardData } from "./dashboard-data";
import { idleInstances, openIdleFindings } from "./fleet";
import { periodEnd } from "./budget-period";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const startOfDay = (time: number) => Math.floor(time / DAY) * DAY;

/** Where the forecast moves if the proposed idle stops happen now. */
export type IdleFix = {
  /** How many idle resources (clusters or single machines) the fix stops. */
  resources: number;
  /** The new moment the limit would be reached, or null when spend would stay under it. */
  reachedAt: number | null;
};

/**
 * The idle fix, or null when it would not change the day the budget runs
 * out (or there is no forecast, no proposal, or nothing left to save).
 * Only findings with a proposed stop count: those are the ones a person can
 * act on now.
 */
export function idleFix(data: DashboardData, budget: BudgetWithLimit): IdleFix | null {
  const forecast = budget.forecastLimitReachedAt;
  const left = budget.limit - budget.spentToDate;
  if (!forecast || left <= 0) return null;
  const proposals = openIdleFindings(data.insights).filter((i) => i.proposedActionId !== null);
  if (proposals.length === 0) return null;
  const machines = idleInstances(data.instances, proposals);
  const idleRate = machines.reduce((sum, m) => sum + m.gpuCount * m.pricePerGpuHour, 0);
  const rateAfter = budget.burnRatePerHour - idleRate;
  const resources = new Set(machines.map((m) => m.clusterId ?? m.id)).size;
  if (idleRate <= 0) return null;

  const reachedAt = rateAfter > 0 ? data.now + (left / rateAfter) * HOUR : null;
  if (reachedAt === null || reachedAt >= periodEnd(budget)) return { resources, reachedAt: null };
  // Only worth saying when it moves the forecast to a later day.
  if (startOfDay(reachedAt) <= startOfDay(Date.parse(forecast))) return null;
  return { resources, reachedAt };
}

/** The sentence in the card's description, and the short line beside its buttons. */
export function idleFixWords(fix: IdleFix, data: DashboardData, budget: BudgetWithLimit) {
  const what =
    fix.resources === 1 ? "the idle cluster" : `the ${formatCount(fix.resources, "idle cluster")}`;
  const stopping = `Stopping ${what}`;
  if (fix.reachedAt === null) {
    return {
      sentence: `${stopping} keeps spend under ${formatWholeMoney(budget.limit)}.`,
      short: "Idle fix keeps it under budget.",
    };
  }
  return {
    sentence: `${stopping} moves this to ${formatDayName(fix.reachedAt, data.now)}.`,
    short: `Idle fix moves this to ${formatDayName(fix.reachedAt, data.now, "short")}.`,
  };
}
