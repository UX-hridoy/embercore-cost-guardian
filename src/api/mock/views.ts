/**
 * Turns the mock's memory into contract data at a moment in time. Anything
 * that changes with time (an action's steps, an instance's status, the
 * cost of an idle cluster) is worked out here from the clock, never
 * stored. The budget's figures are in `budget-view.ts`.
 */
import type { Action, ActionStep, Insight, Instance, InstanceStatus } from "../schemas";
import {
  UNDO_WINDOW_MS,
  stepsFor,
  timelineFor,
  undoStepLabels,
  undoTimelineFor,
  type DataFreshness,
  type Timeline,
  type UndoTimeline,
} from "./agent";
import { billedBetween, isRunningAt, roundToCent } from "./billing";
import type { ActionRecord, InsightRecord, InstanceRecord, MockState } from "./state";
import { count, dollars } from "./words";

const MINUTE = 60_000;
const iso = (time: number) => new Date(time).toISOString();

/** When the newest measurements arrived, as of `now`: now itself while they arrive live. */
export const dataUpdatedAt = (state: MockState, now: number) => state.dataUpdatedAt ?? now;

/** How old the measurements are at a moment, in minutes. */
export const dataAgeMinutes = (state: MockState, at: number) =>
  Math.max(0, at - dataUpdatedAt(state, at)) / MINUTE;

/** The data's age and the "Ignore data older than" setting, as the agent judges them. */
export function dataFreshness(state: MockState): DataFreshness {
  return {
    ageMinutesAt: (at) => dataAgeMinutes(state, at),
    staleAfterMinutes: state.settings.idleRule.staleAfterMinutes,
  };
}

/** True when the data is older than the setting allows (edge case A12). */
export const isStale = (state: MockState, at: number) =>
  dataAgeMinutes(state, at) > state.settings.idleRule.staleAfterMinutes;

/** True while a budget rule is approved but spend has not reached its trigger. */
export const isWaitingForTrigger = (record: ActionRecord) =>
  record.approvedAt !== null &&
  record.cancelledAt === null &&
  record.plan.triggerSpend !== null &&
  record.triggeredAt === null;

/** The resource a machine belongs to: its cluster, or itself. */
export const resourceOf = (record: InstanceRecord) =>
  record.instance.clusterId ?? record.instance.id;

/** The machines an action works on. */
export function machinesOf(state: MockState, record: ActionRecord): InstanceRecord[] {
  return record.instanceIds.flatMap((id) => {
    const machine = state.instances.get(id);
    return machine ? [machine] : [];
  });
}

/**
 * The course of an approved action's current attempt; null before approval,
 * while a budget rule waits for its trigger, and after it was withdrawn.
 */
export function timelineOf(state: MockState, record: ActionRecord): Timeline | null {
  if (record.approvedAt === null || isWaitingForTrigger(record)) return null;
  if (record.plan.triggerSpend !== null && record.triggeredAt === null) return null;
  return timelineFor(record, machinesOf(state, record), dataFreshness(state));
}

/** A machine as the contract describes it, with its status at `now`. */
export function instanceView(state: MockState, record: InstanceRecord, now: number): Instance {
  let status: InstanceStatus = isRunningAt(record, now) ? "running" : "stopped";
  for (const action of state.actions.values()) {
    if (!action.instanceIds.includes(record.instance.id)) continue;
    const undo = undoTimelineFor(action);
    const restarting = undo ? (undo.restartedAt ?? undo.at) : 0;
    if (undo && undo.requestedAt <= now && now < restarting) status = "restarting";
    const timeline = timelineOf(state, action);
    if (!timeline || now >= timeline.outcome.at) continue;
    const step = timeline.steps.findIndex((s) => s.startedAt <= now && now < s.finishedAt);
    if (step === 1 && action.action.type === "snapshot-and-stop") status = "snapshotting";
    if (step === 2) status = "stopping";
  }
  return { ...record.instance, status };
}

/** The status of one step at `now`, given where its course ends. */
function stepStatus(
  step: { startedAt: number; finishedAt: number } | undefined,
  ending: { index: number; status: "failed" | "cancelled" } | null,
  index: number,
  now: number,
): ActionStep["status"] {
  if (!step || now < step.startedAt) return "pending";
  if (now < step.finishedAt) return "running";
  return ending?.index === index ? ending.status : "done";
}

/** Where an action's course ends badly, if it does. */
function endingOf(timeline: Timeline): { index: number; status: "failed" | "cancelled" } | null {
  const { outcome } = timeline;
  return outcome.kind === "completed" ? null : { index: outcome.step, status: outcome.kind };
}

/** One step as the contract describes it. */
function stepView(
  label: string,
  estimatedSeconds: number | null,
  step: { startedAt: number; finishedAt: number } | undefined,
  status: ActionStep["status"],
  now: number,
): ActionStep {
  return {
    label,
    estimatedSeconds,
    status,
    startedAt: step && step.startedAt <= now ? iso(step.startedAt) : null,
    finishedAt: step && step.finishedAt <= now ? iso(step.finishedAt) : null,
  };
}

/** The undo's three steps at `now` (screens 02.5, 02.6, 02.19). */
function undoStepsView(undo: UndoTimeline | null, machineCount: number, now: number): ActionStep[] {
  if (!undo || now < undo.requestedAt) return [];
  const ending = undo.failure ? { index: undo.failure.step, status: "failed" as const } : null;
  return undoStepLabels(machineCount).map((label, index) => {
    const step = undo.steps[index];
    return stepView(label, null, step, stepStatus(step, ending, index, now), now);
  });
}

/** A step label with its placeholders filled in from the action's machines and plan. */
function stepLabel(state: MockState, record: ActionRecord, template: string): string {
  const machines = machinesOf(state, record);
  const gpus = machines.reduce((sum, machine) => sum + machine.instance.gpuCount, 0);
  const gpuType = machines[0]?.instance.gpuType ?? "GPU";
  const instances = machines.length === 1 ? "instance" : count(machines.length, "instance");
  return template
    .replace("{instances}", instances)
    .replace("{gpus}", `${gpus} ${gpuType}${gpus === 1 ? "" : "s"}`)
    .replace("{trigger}", dollars(record.plan.triggerSpend ?? 0));
}

/**
 * What a stop without snapshot changes in the action's figures: nothing is
 * stored, so there is no storage cost and the saving is the full hourly
 * price × 24 (screen 02.17: "up to $215.28/day").
 */
function withoutSnapshotFigures(state: MockState, record: ActionRecord): Partial<Action> {
  const { savingsPerDay, snapshotStoragePerDay } = record.action;
  const gross = roundToCent(savingsPerDay + snapshotStoragePerDay);
  const gpus = machinesOf(state, record).reduce((sum, m) => sum + m.instance.gpuCount, 0);
  return {
    impact: `Stops ${count(gpus, "GPU")} · no snapshot · saves up to $${gross.toFixed(2)}/day`,
    savingsPerDay: gross,
    snapshotStoragePerDay: 0,
    snapshotSizeGb: 0,
    lostOnStop: [...record.action.lostOnStop, "A snapshot: there is no safety copy of the disk"],
  };
}

/** An action as the contract describes it, at `now`. */
export function actionView(state: MockState, record: ActionRecord, now: number): Action {
  const timeline = timelineOf(state, record);
  const waiting = isWaitingForTrigger(record);
  const withdrawnRule = record.approvedAt !== null && record.cancelledAt !== null;
  const steps: ActionStep[] = stepsFor(record.action.type).map((template, index) => {
    const label = stepLabel(state, record, template.label);
    if (timeline) {
      const step = timeline.steps[index];
      const status = stepStatus(step, endingOf(timeline), index, now);
      return stepView(label, template.estimatedSeconds, step, status, now);
    }
    // A budget rule waiting for its trigger: step 1 runs from the approval (screen 03.3).
    if (index === 0 && record.approvedAt !== null && (waiting || withdrawnRule)) {
      const finishedAt = record.cancelledAt ?? Number.POSITIVE_INFINITY;
      const step = { startedAt: record.approvedAt, finishedAt };
      const status = withdrawnRule ? "cancelled" : "running";
      return stepView(label, template.estimatedSeconds, step, status, now);
    }
    return stepView(label, template.estimatedSeconds, undefined, "pending", now);
  });
  const undo = undoTimelineFor(record);
  const base: Action = {
    ...record.action,
    ...(record.withoutSnapshot ? withoutSnapshotFigures(state, record) : {}),
    // A stop without snapshot has no snapshot step at all (B5); the others keep their order.
    steps: record.withoutSnapshot ? steps.filter((_, index) => index !== 1) : steps,
    withoutSnapshot: record.withoutSnapshot,
    undoSteps: undoStepsView(undo, record.instanceIds.length, now),
    trigger: record.plan.triggerSpend === null ? null : { atSpend: record.plan.triggerSpend },
    attempt: record.attempt,
    approvedBy: record.approvedBy,
  };
  if (!timeline) {
    if (record.cancelledAt !== null) {
      return { ...base, status: "cancelled", error: record.cancelReason ?? base.error };
    }
    return { ...base, status: waiting ? "approved" : "proposed" };
  }
  const { outcome } = timeline;
  if (now < outcome.at) return { ...base, status: "running" };
  if (outcome.kind !== "completed") {
    return { ...base, status: outcome.kind, error: outcome.message };
  }
  const done = {
    ...base,
    executedAt: iso(outcome.at),
    undoExpiresAt: iso(outcome.at + UNDO_WINDOW_MS),
  };
  if (!undo || now < undo.requestedAt) return { ...done, status: "completed" };
  if (now < undo.at) return { ...done, status: "undoing" };
  return undo.failure
    ? { ...done, status: "failed", error: undo.failure.message }
    : { ...done, status: "undone" };
}

/**
 * A finding's cost so far at a moment: its starting figure plus what its
 * machines were billed since, until they woke up. Frozen once it closes.
 */
export function costSoFarAt(state: MockState, record: InsightRecord, time: number): number {
  if (!record.accrues) return record.costAtStart;
  const machines = record.insight.resourceIds.flatMap((id) => state.instances.get(id) ?? []);
  const wakes = machines.flatMap((machine) =>
    machine.busyFrom === null ? [] : [machine.busyFrom],
  );
  const until = Math.min(time, ...wakes);
  const from = record.accruesFrom ?? state.startedAt;
  return (
    record.costAtStart +
    machines.reduce((sum, machine) => sum + billedBetween(machine, from, until), 0)
  );
}

/** A finding as the contract describes it, at `now`. */
export function insightView(state: MockState, record: InsightRecord, now: number): Insight {
  const { insight } = record;
  const costSoFar = costSoFarAt(state, record, now);
  // A snooze ends by itself.
  const snoozeOver =
    insight.status === "snoozed" &&
    insight.snoozedUntil !== null &&
    Date.parse(insight.snoozedUntil) <= now;
  return {
    ...insight,
    status: snoozeOver ? "open" : insight.status,
    snoozedUntil: snoozeOver ? null : insight.snoozedUntil,
    costSoFar: roundToCent(costSoFar),
  };
}
