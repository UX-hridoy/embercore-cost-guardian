/**
 * Brings the mock's memory up to date before each request. When an
 * action's step, stop, completion or restart moment has passed, its
 * lasting effects are written once, stamped with the moment they happened
 * (not the moment someone looked): log rows, stopped or resumed billing,
 * the finding's new status. Polling often or rarely gives the same history.
 *
 * Two things the agent does on its own are worked out here too: a budget
 * rule starts when spend reaches its trigger, and a finding put back to
 * Watching by an undo is proposed again once the resource stays idle.
 */
import { budgetRecheck, recheck, undoTimelineFor, type Timeline } from "./agent";
import { spendAt } from "./budget-view";
import { startBilling, stopBilling } from "./billing";
import { logEvent } from "./log";
import {
  billingStoppedRow,
  endedBadlyRow,
  jobPausedRow,
  recheckedRow,
  snapshotRow,
  stoppedRow,
  undoneRow,
  type LogRow,
  type Refs,
} from "./log-rows";
import { proposeAgainAfterTurnOff } from "./budget-rules";
import { settleReproposals } from "./reproposal";
import type { StoppedOutside } from "../schemas";
import type { ActionRecord, InsightRecord, MockState } from "./state";
import { costSoFarAt, dataFreshness, isWaitingForTrigger, machinesOf, timelineOf } from "./views";

const SECOND = 1000;
const UNDO_WINDOW_MS = 10 * 60 * SECOND;

export { logEvent, type NewLogRow } from "./log";

/** Stops a finding's cost from growing, keeping its figure at a moment. */
export function freezeCost(state: MockState, record: InsightRecord, at: number): void {
  record.costAtStart = costSoFarAt(state, record, at);
  record.accrues = false;
}

/** Runs `effect` once per action and name. */
function once(record: ActionRecord, name: string, effect: () => void): void {
  if (record.applied.has(name)) return;
  record.applied.add(name);
  effect();
}

/** The links of every row about an action. */
const refsOf = (record: ActionRecord): Refs => ({
  insightId: record.action.insightId,
  actionId: record.action.id,
  resourceIds: record.instanceIds,
});

/**
 * The log rows of a Snapshot & stop's steps (screen 05.1), each written
 * once its step has finished: re-checked, snapshot saved, stopped, billing
 * stopped. A skipped snapshot (a retry after a failed stop) has no row.
 */
function settleStepRows(
  state: MockState,
  record: ActionRecord,
  timeline: Timeline,
  now: number,
): void {
  if (record.action.type !== "snapshot-and-stop") return;
  const machines = machinesOf(state, record);
  const refs = refsOf(record);
  const { outcome } = timeline;
  const failedAt = outcome.kind === "completed" ? Number.POSITIVE_INFINITY : outcome.step;
  const insight = state.insights.get(record.action.insightId)?.insight;
  const rows: { index: number; row: () => LogRow }[] = [
    { index: 0, row: () => recheckedRow(insight?.evidence ?? [], refs) },
    {
      index: 1,
      row: () => {
        const step = timeline.steps[1];
        return snapshotRow(
          machines,
          {
            sizeGb: record.action.snapshotSizeGb,
            storagePerDay: record.action.snapshotStoragePerDay,
            tookMs: step ? step.finishedAt - step.startedAt : 0,
          },
          refs,
        );
      },
    },
    { index: 2, row: () => stoppedRow(machines, outcome.at + UNDO_WINDOW_MS, refs) },
  ];
  for (const { index, row } of rows) {
    const step = timeline.steps[index];
    if (!step || now < step.finishedAt || index >= failedAt) continue;
    if (index === 1 && (record.skipSnapshot || record.withoutSnapshot)) continue;
    once(record, `step-${index}-${record.attempt}`, () =>
      logEvent(state, { ...row(), at: step.finishedAt }),
    );
  }
}

/**
 * How a teammate stopped the machines before the re-check (B2, screen
 * 02.15), when that is what happened: who, when, where and whether they
 * kept a snapshot. null for any other outcome.
 */
function stoppedOutsideOf(record: ActionRecord): StoppedOutside | null {
  const race = record.plan.race;
  if (race?.kind !== "stopped-by-other" || record.approvedAt === null) return null;
  const at = record.approvedAt + (record.plan.stepSeconds[0] - race.secondsBeforeRecheck) * 1000;
  return {
    by: race.by,
    at: new Date(at).toISOString(),
    via: race.via,
    withSnapshot: race.withSnapshot,
  };
}

/**
 * Leaves a budget finding open without the rule that was called off
 * (contract section 9): the forecast still stands, but the job may not be
 * paused (protected, serving, stale data). Its panel still shows what
 * happened, from the action, and a person can still raise the budget.
 */
export function detachRule(insightRecord: InsightRecord, record: ActionRecord): void {
  if (insightRecord.insight.proposedActionId !== record.action.id) return;
  insightRecord.insight = { ...insightRecord.insight, proposedActionId: null };
}

/** What the end of an attempt does to its finding and the log. */
function settleOutcome(state: MockState, record: ActionRecord, outcome: Timeline["outcome"]): void {
  const insightRecord = state.insights.get(record.action.insightId);
  const machines = machinesOf(state, record);
  const refs = refsOf(record);
  if (outcome.kind === "completed") {
    const row =
      record.action.type === "graceful-stop-job"
        ? jobPausedRow(machines, refs)
        : billingStoppedRow(machines, refs);
    logEvent(state, { ...row, at: outcome.at });
    if (insightRecord) {
      freezeCost(state, insightRecord, outcome.stoppedAt);
      insightRecord.insight = {
        ...insightRecord.insight,
        status: "resolved",
        resolvedReason: "stopped",
        closedAt: new Date(outcome.at).toISOString(),
      };
    }
    return;
  }
  const cancelled = outcome.kind === "cancelled";
  logEvent(state, {
    ...endedBadlyRow(cancelled ? "action-cancelled" : "action-failed", outcome.message, refs),
    at: outcome.at,
  });
  if (!cancelled || !insightRecord) return;
  // Spend fell back below a budget rule's trigger: the finding stays open with a fresh rule.
  if (outcome.reason === "below-trigger") {
    proposeAgainAfterTurnOff(state, record);
    return;
  }
  // A budget pause called off: the forecast still stands, so the finding stays open, without a rule.
  if (record.action.type === "graceful-stop-job") {
    detachRule(insightRecord, record);
    return;
  }
  freezeCost(state, insightRecord, outcome.at);
  // The re-check found a reason not to act: the finding leaves "Needs you".
  const { insight } = insightRecord;
  if (outcome.reason === "became-busy" || outcome.reason === "stopped-by-other") {
    insightRecord.insight = {
      ...insight,
      status: "resolved",
      resolvedReason: outcome.reason,
      closedAt: new Date(outcome.at).toISOString(),
      stoppedOutside: stoppedOutsideOf(record),
    };
  } else {
    insightRecord.insight = {
      ...insight,
      status: "watching",
      blockedBy: outcome.reason,
      proposedActionId: null,
    };
  }
}

/**
 * Writes the effects of the latest undo as its steps pass: the machines
 * run and bill again when step 2 ends; the row is written when step 3 ends
 * (or when a step fails). Then the finding is watched again (contract
 * section 9) and may be proposed again later.
 */
function settleUndo(state: MockState, record: ActionRecord, now: number): void {
  const undo = undoTimelineFor(record);
  if (!undo) return;
  const machines = machinesOf(state, record);
  const tries = record.undoRequests.length;
  const { restartedAt } = undo;
  if (restartedAt !== null && now >= restartedAt) {
    once(record, `restarted-${tries}`, () => {
      for (const machine of machines) startBilling(machine, restartedAt);
    });
  }
  if (now < undo.at) return;
  once(record, `undo-${tries}`, () => {
    const refs = refsOf(record);
    if (undo.failure) {
      logEvent(state, {
        ...endedBadlyRow("action-failed", undo.failure.message, refs),
        at: undo.at,
      });
      return;
    }
    logEvent(state, { ...undoneRow(state.currentUser, machines, refs), at: undo.at });
    const insightRecord = state.insights.get(record.action.insightId);
    if (insightRecord) {
      insightRecord.insight = {
        ...insightRecord.insight,
        status: "watching",
        blockedBy: "just-started",
        resolvedReason: null,
        proposedActionId: null,
        closedAt: null,
      };
      insightRecord.reproposal = { undoneAt: undo.at, fromActionId: record.action.id };
    }
  });
}

/** Spend at a budget rule's re-check, with its trigger; undefined without a budget or trigger. */
function spendAtTrigger(state: MockState, record: ActionRecord, at: number) {
  const budget = [...state.budgets.values()][0];
  const trigger = record.plan.triggerSpend;
  if (!budget || trigger === null) return undefined;
  return { reached: spendAt(state, budget, at), trigger };
}

/** Writes the effects of one action whose moments have passed. */
function settleAction(state: MockState, record: ActionRecord, now: number): void {
  const machines = machinesOf(state, record);
  const timeline = timelineOf(state, record);
  if (!timeline || record.approvedAt === null) return;

  // Keep the re-check's verdict once its moment has passed: the end of step 1,
  // which for a budget pause is the moment spend reached the trigger.
  const recheckStep = timeline.steps[0];
  if (recheckStep && now >= recheckStep.finishedAt && record.recheckResult === null) {
    const at = recheckStep.finishedAt;
    record.recheckResult =
      record.action.type === "graceful-stop-job"
        ? budgetRecheck(machines, at, dataFreshness(state), spendAtTrigger(state, record, at))
        : recheck(machines, at, dataFreshness(state));
  }

  const { outcome } = timeline;
  if (outcome.kind === "completed" && now >= outcome.stoppedAt) {
    once(record, `stopped-${record.attempt}`, () => {
      for (const machine of machines) stopBilling(machine, outcome.stoppedAt);
    });
  }
  settleStepRows(state, record, timeline, now);
  if (now < outcome.at) return;
  once(record, `ended-${record.attempt}`, () => settleOutcome(state, record, outcome));
  settleUndo(state, record, now);
}

/**
 * The moment spend reached `amount`, between `from` and `to`, to the
 * second; null if it had not by `to`. Spend only grows, so a binary search
 * over the billed time finds it.
 */
function momentSpendReached(state: MockState, amount: number, from: number, to: number) {
  const budget = [...state.budgets.values()][0];
  if (!budget) return null;
  if (spendAt(state, budget, from) >= amount) return from;
  if (spendAt(state, budget, to) < amount) return null;
  // Search whole seconds: spend is below the amount at `low` and reached at `high`.
  let low = Math.floor(from / SECOND);
  let high = Math.ceil(to / SECOND);
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    if (spendAt(state, budget, middle * SECOND) >= amount) high = middle;
    else low = middle;
  }
  return Math.min(to, Math.max(from, high * SECOND));
}

/** Starts each approved budget rule whose trigger spend has been reached (screen 03.4). */
function settleTriggers(state: MockState, now: number): void {
  for (const record of state.actions.values()) {
    if (!isWaitingForTrigger(record) || record.approvedAt === null) continue;
    const at = momentSpendReached(state, record.plan.triggerSpend ?? 0, record.approvedAt, now);
    if (at !== null) record.triggeredAt = at;
  }
}

/** Makes the findings whose moment has come, unless Guardian is paused (edge case D4). */
function settleUpcoming(state: MockState, now: number): void {
  if (state.settings.paused) return;
  const due = state.upcoming.filter((finding) => finding.at <= now);
  state.upcoming = state.upcoming.filter((finding) => finding.at > now);
  for (const finding of due) {
    // A finding held back by a pause is made when Guardian resumes.
    const at = Math.max(finding.at, state.settings.resumedAt ?? Number.NEGATIVE_INFINITY);
    const insight = { ...finding.insight.insight, detectedAt: new Date(at).toISOString() };
    state.insights.set(insight.id, { ...finding.insight, insight });
    if (finding.action) state.actions.set(finding.action.action.id, finding.action);
    for (const event of finding.events) logEvent(state, { ...event, at });
  }
}

/**
 * Brings every action, trigger and upcoming finding up to `now`. Call
 * before handling a request. Actions are settled before the triggers, so
 * a stop that ended billing moves a budget rule's moment later, and again
 * after, so a rule that just started shows its effects.
 */
export function settle(state: MockState, now: number): void {
  settleUpcoming(state, now);
  for (const record of state.actions.values()) settleAction(state, record, now);
  settleTriggers(state, now);
  for (const record of state.actions.values()) settleAction(state, record, now);
  settleReproposals(state, now);
}
