/**
 * The body of the budget review panel: "What is driving it" (the running
 * clusters by cost per hour, 03.1) and the rule's facts ("The rule
 * Guardian proposes", "The rule", "What happened"). Every pause says what
 * is lost (agent-behavior.md, section 6).
 */
import type { Action } from "@/api";

import { idleFix } from "../../dashboard/model/idle-fix";
import {
  activityWord,
  groupResources,
  idleFindingFor,
  latestGpuUse,
  type FleetResource,
} from "../../dashboard/model/fleet";
import {
  formatClock,
  formatCount,
  formatDayName,
  formatDuration,
  formatFirstName,
  formatPercent,
  formatRate,
  formatRelative,
  formatWholeMoney,
} from "../../shared/format";
import { CURRENT_USER } from "../../shell/current-user";
import type { ChangeRow } from "../model/review-changes";
import type { NoteView } from "../model/review-evidence";
import {
  checkpointKnown,
  lastCheckpoint,
  pastTrigger,
  pauseTarget,
  type BudgetPhase,
  type BudgetReviewInput,
} from "./budget-input";
import { triggerText, triggeredAt, triggeredOnApproval } from "./budget-header";

const MINUTE = 60_000;

export type DriverRow = {
  id: string;
  name: string;
  /** Its share of the hourly spend, 0 to 100. */
  percent: number;
  /** Ember for idle waste, brand otherwise. */
  tone: "brand" | "wasted";
  perHour: string;
  note: string;
};

export type DriversView = {
  heading: string;
  /** "4 clusters · $31.20/hr". */
  meta: string;
  rows: DriverRow[];
  /** The idle fix under the table (C12), or null when it would not move the day. */
  note: string | null;
};

export type RuleView = { heading: string; rows: ChangeRow[]; notes: NoteView[] };

/** Why a resource costs what it does, in the table's Note column. */
function driverNote(
  input: BudgetReviewInput,
  resource: FleetResource,
  target: FleetResource | null,
  phase: BudgetPhase,
): string {
  if (resource.id === target?.id) {
    if (phase === "paused") {
      const stopped = input.action?.steps[2]?.finishedAt;
      return stopped ? `Paused ${formatClock(stopped)}` : "Paused";
    }
    return "Pause target";
  }
  const idle = idleFindingFor(resource, input.data.insights);
  if (idle?.idleSince) return `Idle ${formatDuration(input.now - Date.parse(idle.idleSince))}`;
  if (resource.protected) return "Protected";
  const word = activityWord(latestGpuUse(input.data.readings.get(resource.id)));
  return word.charAt(0).toUpperCase() + word.slice(1);
}

/** The idle fix sentence under the table: "Stopping idle training-cluster-2 instead moves this to Thursday." */
function idleFixNote(input: BudgetReviewInput, phase: BudgetPhase): string | null {
  const { data, budget } = input;
  const fix = idleFix(data, budget);
  if (!fix) return null;
  const idle = groupResources(data.instances).filter(
    (resource) => idleFindingFor(resource, data.insights)?.proposedActionId,
  );
  const what =
    idle.length === 1 && idle[0]
      ? `idle ${idle[0].name}`
      : `the ${formatCount(fix.resources, "idle cluster")}`;
  const how = phase === "paused" ? "as well" : "instead";
  return fix.reachedAt === null
    ? `Stopping ${what} ${how} keeps spend under ${formatWholeMoney(budget.limit)}.`
    : `Stopping ${what} ${how} moves this to ${formatDayName(fix.reachedAt, data.now)}.`;
}

/**
 * The running clusters by cost per hour, with the pause target named. Once
 * paused (03.4), the target stays first at $0.00/hr, so the table shows
 * what changed. A closed finding or a cancelled rule names no target.
 */
export function budgetDrivers(input: BudgetReviewInput, phase: BudgetPhase): DriversView {
  const { budget } = input;
  const target = phase === "closed" || phase === "cancelled" ? null : pauseTarget(input);
  const resources = groupResources(input.data.instances);
  const running = resources.filter((resource) =>
    resource.instances.some((instance) => instance.status === "running"),
  );
  const pausedTarget =
    phase === "paused" && target && !running.some((resource) => resource.id === target.id)
      ? target
      : null;
  const rate = (resource: FleetResource) => (resource === pausedTarget ? 0 : resource.costPerHour);
  const rows = [...running]
    .sort((a, b) => b.costPerHour - a.costPerHour)
    .map((resource): DriverRow => ({
      id: resource.id,
      name: resource.name,
      percent: budget.burnRatePerHour > 0 ? (rate(resource) / budget.burnRatePerHour) * 100 : 0,
      tone: idleFindingFor(resource, input.data.insights) ? "wasted" : "brand",
      perHour: formatRate(rate(resource), "hr"),
      note: driverNote(input, resource, target, phase),
    }));
  if (pausedTarget) {
    rows.unshift({
      id: pausedTarget.id,
      name: pausedTarget.name,
      percent: 0,
      tone: "brand",
      perHour: formatRate(0, "hr"),
      note: driverNote(input, pausedTarget, target, phase),
    });
  }
  return {
    heading: phase === "paused" ? "What is still running" : "What is driving it",
    meta: `${formatCount(running.length, "cluster")} · ${formatRate(budget.burnRatePerHour, "hr")}`,
    rows,
    note: phase === "closed" ? null : idleFixNote(input, phase),
  };
}

/** "prod-inference and all other clusters": what a pause never touches. */
function untouched(input: BudgetReviewInput, target: FleetResource | null): string {
  const kept = groupResources(input.data.instances)
    .filter((resource) => resource.protected && resource.id !== target?.id)
    .filter((resource) => resource.instances.some((instance) => instance.status === "running"))
    .map((resource) => resource.name);
  return kept.length ? `${kept.join(", ")} and all other clusters` : "All other clusters";
}

/** "About 2 minutes of work": the work between the job's save and its stop. */
function workLost(input: BudgetReviewInput): string | null {
  const saved = input.action?.steps[1]?.finishedAt;
  const stopped = input.action?.steps[2]?.finishedAt;
  if (!saved || !stopped) return null;
  const minutes = Math.max(1, Math.round((Date.parse(stopped) - Date.parse(saved)) / MINUTE));
  return `About ${formatCount(minutes, "minute")} of work`;
}

/**
 * Who hears about the pause (B15, decision 75): the job's owner, when it
 * is someone other than the person approving. "Notifies" before the pause,
 * "Notified" after it.
 */
function notifiesRow(action: Action, paused: boolean): ChangeRow[] {
  if (action.notifies === CURRENT_USER.email) return [];
  const who = `${formatFirstName(action.notifies)} (${action.notifies})`;
  return [
    {
      icon: "info",
      label: paused ? "Notified" : "Notifies",
      value: paused ? `${who}, when the job was paused` : `${who}, when the job is paused`,
    },
  ];
}

/** The rule's facts for each phase, with the caution when no save point is known (C5). */
export function budgetRule(input: BudgetReviewInput, phase: BudgetPhase): RuleView | null {
  const { action, budget, now } = input;
  if (!action || phase === "closed" || phase === "cancelled") return null;
  const target = pauseTarget(input);
  const name = target?.name ?? "The job";
  const known = checkpointKnown(target);
  const trigger = triggerText(input);
  const percent = formatPercent(budget.proposePauseAtPercent);
  const perHour = target ? formatRate(target.costPerHour, "hr") : undefined;
  const lost = action.lostOnStop[0] ?? "Work since the job’s last save";
  const notes: NoteView[] = known
    ? []
    : [
        {
          tone: "warning",
          label: "No save point found",
          message:
            "Guardian can’t see where this job saves progress. Anything since its own last save is lost.",
        },
      ];

  if (phase === "paused") {
    const at = triggeredAt(input);
    const saved = action.steps[1]?.finishedAt;
    return {
      heading: "What happened",
      rows: [
        {
          icon: "time",
          label: "When",
          value: triggeredOnApproval(input)
            ? `Spend was past ${trigger} when the rule was approved`
            : `Spend reached ${trigger}${at ? ` at ${formatClock(at)}` : ""}`,
        },
        { icon: "stop", label: "Stopped", value: `${name}, after it saved`, amount: perHour },
        {
          icon: "restart",
          label: "Resumes from",
          value:
            known && saved
              ? `Its checkpoint, saved at ${formatClock(saved)}`
              : "The job’s own last save. Guardian can’t see when",
        },
        { icon: "lose", label: "Not kept", value: (known && workLost(input)) || lost },
        { icon: "lock", label: "Untouched", value: untouched(input, target) },
        ...notifiesRow(action, true),
      ],
      notes: [],
    };
  }

  const checkpoint = lastCheckpoint(target);
  return {
    heading: phase === "proposal" ? "The rule Guardian proposes" : "The rule",
    rows: [
      {
        icon: "time",
        label: "When",
        value: pastTrigger(input)
          ? `Spend is already past ${trigger}, which is ${percent}`
          : `Spend reaches ${trigger}, which is ${percent}`,
      },
      { icon: "stop", label: "Stops", value: `${name}, gracefully`, amount: perHour },
      {
        icon: "restart",
        label: "Resumes from",
        value:
          known && checkpoint
            ? `Its last checkpoint, saved ${formatRelative(checkpoint, now, "short")}`
            : known
              ? "Its last checkpoint"
              : "Unknown",
      },
      { icon: "lose", label: "Not kept", value: lost },
      { icon: "lock", label: "Untouched", value: untouched(input, target) },
      ...notifiesRow(action, false),
    ],
    notes,
  };
}
