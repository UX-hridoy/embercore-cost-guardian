/**
 * What the budget review panel (Figma 03.1 to 03.4) is worked out from,
 * the state it is in, and the facts its parts share: the job the rule
 * pauses and the moments of its steps.
 */
import type { Action, BudgetWithLimit, Insight } from "@/api";

import type { DashboardData } from "../../dashboard/model/dashboard-data";
import { groupResources, type FleetResource } from "../../dashboard/model/fleet";

const HOUR = 3_600_000;
/** Forecast moments are straight-line estimates: given to the nearest 15 minutes. */
const ROUNDING = 15 * 60_000;

export type BudgetReviewInput = {
  /** The dashboard's reads: the budget, machines, findings, readings and who set the budget. */
  data: DashboardData;
  budget: BudgetWithLimit;
  insight: Insight;
  /** The finding's pause rule, or null when it has none. */
  action: Action | null;
  /** True while data is stale: approving is refused (A12). */
  stale: boolean;
  now: number;
};

export type BudgetPhase =
  /** The rule waits for approval (03.1, 03.2, and over budget, C6). */
  | "proposal"
  /** Approved, waiting for spend to reach its trigger (03.3). */
  | "rule-on"
  /** Spend reached the trigger: the job is saving and stopping. */
  | "running"
  /** The job saved and stopped (03.4). */
  | "paused"
  /** The rule's run failed. */
  | "failed"
  /**
   * The rule was called off before it acted: its job was protected, or the
   * re-check when spend reached the trigger said no (contract section 9).
   */
  | "cancelled"
  /** The finding closed: the budget was raised (C11), or it got back on pace. */
  | "closed";

export function budgetPhase(insight: Insight, action: Action | null): BudgetPhase {
  switch (action?.status) {
    case "approved":
      return "rule-on";
    case "running":
      return "running";
    case "completed":
      return "paused";
    case "failed":
      return "failed";
    case "cancelled":
      // A rule someone approved and Guardian called off; a withdrawn proposal was never approved.
      if (action.approvedBy !== null && insight.status === "open") return "cancelled";
      break;
    case "proposed":
      if (insight.status === "open") return "proposal";
      break;
  }
  return insight.status === "open" && action === null ? "proposal" : "closed";
}

/** The job the rule pauses, as one resource ("finetune-llama-70b · pause target"). */
export function pauseTarget(input: BudgetReviewInput): FleetResource | null {
  const id = input.action?.targetResourceId;
  if (!id) return null;
  return groupResources(input.data.instances).find((resource) => resource.id === id) ?? null;
}

/** True when every machine of the job has a known checkpoint location (edge case C5). */
export function checkpointKnown(target: FleetResource | null): boolean {
  return target !== null && target.instances.every((instance) => instance.checkpointPath !== null);
}

/** The newest checkpoint the job saved, if Guardian can see one. */
export function lastCheckpoint(target: FleetResource | null): string | null {
  const times = (target?.instances ?? []).flatMap((instance) =>
    instance.lastCheckpointAt ? [Date.parse(instance.lastCheckpointAt)] : [],
  );
  return times.length ? new Date(Math.max(...times)).toISOString() : null;
}

/** True when spend has already passed the rule's trigger: approving pauses the job at once. */
export function pastTrigger(input: BudgetReviewInput): boolean {
  const trigger = input.action?.trigger?.atSpend;
  return trigger !== undefined && input.budget.spentToDate >= trigger;
}

/**
 * When spend reaches the rule's trigger at the current rate, to the
 * nearest 15 minutes ("Triggers around Wed 00:30", 03.3); null if never.
 */
export function triggerMoment(input: BudgetReviewInput): number | null {
  const trigger = input.action?.trigger?.atSpend;
  const { budget, now } = input;
  if (trigger === undefined) return null;
  if (budget.spentToDate >= trigger) return now;
  if (budget.burnRatePerHour <= 0) return null;
  const at = now + ((trigger - budget.spentToDate) / budget.burnRatePerHour) * HOUR;
  return Math.round(at / ROUNDING) * ROUNDING;
}

/** True once spend has passed the limit (edge case C6). */
export const overBudget = (budget: BudgetWithLimit) => budget.spentToDate > budget.limit;
