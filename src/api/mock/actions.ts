/**
 * Approve, retry, undo and cancel, with the agent's rules enforced. A
 * refusal names the rule in plain English, so the screen can show it as it is.
 */
import type { Action, RunActionRequest } from "../schemas";
import { staleMessage, undoTimelineFor } from "./agent";
import { proposeAgainAfterTurnOff } from "./budget-rules";
import { stopBilling } from "./billing";
import { approvedRow, retriedRow, settingRow } from "./log-rows";
import { refuse } from "./refusal";
import type { ActionRecord, MockState } from "./state";
import { spendAt } from "./budget-view";
import {
  actionView,
  dataAgeMinutes,
  insightView,
  isStale,
  isWaitingForTrigger,
  machinesOf,
  timelineOf,
} from "./views";
import { logEvent } from "./log";
import { firstName } from "./words";

const SECOND = 1000;

/** Finds an action or refuses with "not found". */
function findAction(state: MockState, id: string) {
  return state.actions.get(id) ?? refuse("not-found", "This action no longer exists.");
}

/** The links of every log row about an action. */
const refsOf = (record: ActionRecord) => ({
  insightId: record.action.insightId,
  actionId: record.action.id,
  resourceIds: record.instanceIds,
});

/**
 * Refuses when a rule forbids acting on these machines or this finding:
 * the finding must be open, nothing protected, serving or reserved, the
 * confidence not low, nothing blocking, and the data fresh (by the "Ignore
 * data older than" setting).
 */
function enforceRules(state: MockState, record: ActionRecord, now: number): void {
  const insightRecord = state.insights.get(record.action.insightId);
  const insight = insightRecord ? insightView(state, insightRecord, now) : null;
  if (!insight || insight.status !== "open") refuse("conflict", "This finding is no longer open.");

  const machines = machinesOf(state, record);
  if (machines.some((m) => m.instance.protected))
    refuse("blocked-by-rule", "Protected. Guardian will not act.");
  if (machines.some((m) => m.instance.workloadType === "serving")) {
    refuse("blocked-by-rule", "Serving endpoint. Guardian never stops it.");
  }
  if (machines.some((m) => m.instance.capacityType === "reserved")) {
    refuse("blocked-by-rule", "Reserved capacity is prepaid. Stopping it saves nothing.");
  }
  if (insight.confidence === "low" || insight.blockedBy !== null) {
    refuse("blocked-by-rule", "Guardian never proposes a stop on low confidence.");
  }
  if (isStale(state, now)) refuse("blocked-by-rule", staleMessage(dataAgeMinutes(state, now)));
}

/**
 * Reveals a race planned for this action (edge cases B1, B2): the machines
 * became busy, or a teammate stopped them, just before the re-check.
 */
function revealRace(state: MockState, record: ActionRecord, now: number): void {
  const race = record.plan.race;
  if (!race) return;
  const at = now + (record.plan.stepSeconds[0] - race.secondsBeforeRecheck) * SECOND;
  for (const machine of machinesOf(state, record)) {
    // Either way, the teammate's request is the machine's latest activity: an API call.
    machine.lastActivityAt = at;
    machine.lastActivity = { kind: "api-call", by: race.by };
    if (race.kind === "stopped-by-other") {
      stopBilling(machine, at);
      machine.stoppedBy = race.by;
    } else {
      machine.busyFrom = at;
      machine.instance = { ...machine.instance, jobState: "running" };
      machine.profile.push({ from: at, ...race.behavior });
    }
  }
}

/** True when spend has reached a budget rule's trigger by `now`. */
function triggerReached(state: MockState, record: ActionRecord, now: number): boolean {
  const budget = [...state.budgets.values()][0];
  const trigger = record.plan.triggerSpend;
  return trigger === null || (budget !== undefined && spendAt(state, budget, now) >= trigger);
}

/**
 * Approves a proposed action. Refused when it is not a proposal any more
 * (a second approval), when the finding is no longer open, or when a rule
 * forbids acting: protected, serving, reserved, low confidence, stale data.
 * A budget rule whose trigger spend is not reached waits as "approved"
 * (screen 03.3); otherwise the action starts at once.
 */
export function approve(
  state: MockState,
  now: number,
  id: string,
  options: RunActionRequest = {},
): Action {
  const record = findAction(state, id);
  const current = actionView(state, record, now);
  if (current.status === "cancelled") refuse("conflict", "This proposal was withdrawn.");
  if (current.status !== "proposed") {
    refuse("conflict", "This action was already approved. Its progress is shown here.");
  }
  enforceRules(state, record, now);
  if (options.withoutSnapshot) enforceCanSkipSnapshot(record);

  record.withoutSnapshot = options.withoutSnapshot === true;
  record.approvedAt = now;
  record.attemptStartedAt = now;
  record.approvedBy = state.currentUser;
  if (record.plan.triggerSpend !== null && triggerReached(state, record, now)) {
    record.triggeredAt = now;
  }
  revealRace(state, record, now);
  const autonomy = state.autonomy.get(record.action.type);
  if (autonomy)
    state.autonomy.set(record.action.type, {
      ...autonomy,
      approvalCount: autonomy.approvalCount + 1,
    });

  const type =
    record.action.type === "graceful-stop-job"
      ? "graceful-stop-job"
      : record.withoutSnapshot
        ? "stop-without-snapshot"
        : "snapshot-and-stop";
  logEvent(state, {
    ...approvedRow(state.currentUser, type, machinesOf(state, record), refsOf(record)),
    at: now,
  });
  return actionView(state, record, now);
}

/**
 * Runs a failed action again (contract section 9, "Retry"). The attempt
 * starts again at the re-check, as every action does; after a failed stop
 * the snapshot exists, so that step is skipped (B8). The same rules as an
 * approval apply. A failed undo is retried with `undo` instead (B10).
 */
export function retry(
  state: MockState,
  now: number,
  id: string,
  options: RunActionRequest = {},
): Action {
  const record = findAction(state, id);
  const current = actionView(state, record, now);
  if (current.status !== "failed") refuse("conflict", "Only a failed action can be retried.");
  if (undoTimelineFor(record) !== null) {
    refuse("conflict", "The restart failed, not the stop. Use Retry restart.");
  }
  enforceRules(state, record, now);
  if (options.withoutSnapshot) enforceCanSkipSnapshot(record);

  const outcome = timelineOf(state, record)?.outcome;
  const failedStep = outcome?.kind === "failed" ? outcome.step : null;
  record.skipSnapshot =
    record.skipSnapshot || (record.action.type === "snapshot-and-stop" && failedStep === 2);
  record.withoutSnapshot = record.withoutSnapshot || options.withoutSnapshot === true;
  record.attempt += 1;
  record.attemptStartedAt = now;
  record.recheckResult = null;
  record.protectedAt = null;
  // The person who chose to go on without a snapshot is the one who approved this attempt.
  if (options.withoutSnapshot) record.approvedBy = state.currentUser;
  logEvent(state, {
    ...retriedRow(state.currentUser, record.attempt, refsOf(record), record.withoutSnapshot),
    at: now,
  });
  return actionView(state, record, now);
}

/**
 * Refuses "stop without snapshot" for anything but a snapshot & stop, and
 * once a snapshot already exists (it is never thrown away). Only a person
 * can ask for it; Guardian never skips the snapshot by itself (agent
 * rules, section 6).
 */
function enforceCanSkipSnapshot(record: ActionRecord): void {
  if (record.action.type !== "snapshot-and-stop") {
    refuse("blocked-by-rule", "Only a snapshot & stop can run without its snapshot.");
  }
  if (record.skipSnapshot) {
    refuse("conflict", "The snapshot already exists, so it is kept. Use Retry stop.");
  }
}

/**
 * Undoes a completed stop: the machines restart on the held GPUs in three
 * steps, about 1 min 40 s ("undoing"). Only before `undoExpiresAt`; after
 * that the GPUs are released. A restart that failed can be tried again
 * within the same window.
 */
export function undo(state: MockState, now: number, id: string): Action {
  const record = findAction(state, id);
  const current = actionView(state, record, now);
  if (current.status === "undone") refuse("conflict", "This stop was already undone.");
  if (current.status === "undoing") refuse("conflict", "The restart is already under way.");
  const failedRestart = current.status === "failed" && undoTimelineFor(record) !== null;
  if ((current.status !== "completed" && !failedRestart) || current.undoExpiresAt === null) {
    refuse("conflict", "Only a finished stop can be undone.");
  }
  if (record.action.type !== "snapshot-and-stop") {
    refuse(
      "blocked-by-rule",
      "Resuming would trigger the rule again. Raise the budget or stop something else first.",
    );
  }
  const machines = machinesOf(state, record);
  const gpu = machines[0]?.instance.gpuType ?? "GPU";
  if (now >= Date.parse(current.undoExpiresAt)) {
    refuse(
      "blocked-by-rule",
      `The 10-minute undo window has closed. Restart from the snapshot when ${gpu}s are available.`,
    );
  }
  record.undoRequests.push(now);
  return actionView(state, record, now);
}

/**
 * Withdraws a proposal that has not been approved, or turns off a budget
 * rule still waiting for its trigger (screen 03.3, "Turn off rule").
 * Anything that has started cannot be cancelled; its re-check is what
 * stops it safely.
 */
export function cancel(state: MockState, now: number, id: string): Action {
  const record = findAction(state, id);
  const status = actionView(state, record, now).status;
  const waitingRule = status === "approved" && isWaitingForTrigger(record);
  if (status !== "proposed" && !waitingRule) {
    refuse(
      "conflict",
      "Only a proposal that has not been approved, or a rule still waiting, can be cancelled.",
    );
  }
  record.cancelledAt = now;
  const who = firstName(state.currentUser);
  logEvent(state, {
    ...settingRow(
      state.currentUser,
      waitingRule ? `${who} turned off the pause rule` : `${who} withdrew the proposal`,
      refsOf(record),
    ),
    kind: "action-cancelled",
    at: now,
  });
  // Turning a rule off keeps the finding open with a fresh rule (contract section 9).
  if (waitingRule) proposeAgainAfterTurnOff(state, record);
  return actionView(state, record, now);
}
