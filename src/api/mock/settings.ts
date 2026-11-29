/**
 * Snooze, dismiss, protect, budget and autonomy changes, with their rules.
 */
import type {
  ActionType,
  AutonomyLevel,
  AutonomySetting,
  Budget,
  DismissReason,
  Insight,
  Instance,
  UpdateBudgetRequest,
} from "../schemas";
import { refuse } from "./refusal";
import { PROTECTED_MESSAGE } from "./agent";
import type { ActionRecord, MockState } from "./state";
import { actionView, insightView, instanceView, isWaitingForTrigger, timelineOf } from "./views";
import { budgetView } from "./budget-view";
import { followBudgetChange } from "./budget-rules";
import { dismissedRow, endedBadlyRow } from "./log-rows";
import { detachRule } from "./world";
import { logEvent } from "./log";
import { dollars, firstName } from "./words";

const DAY = 24 * 3_600_000;

/** The Guardrails page's words for each action type and level (screen 04.1). */
const AUTONOMY_ROW: Record<ActionType, string> = {
  "snapshot-and-stop": "Stop idle GPUs",
  "graceful-stop-job": "Pause a job at the budget",
  "delete-storage": "Delete idle storage",
  notify: "Send alerts",
  "hard-stop": "Hard stop at 100%",
};
const LEVEL_WORD: Record<AutonomyLevel, string> = {
  "suggest-only": "Suggest",
  "ask-first": "Ask first",
  automatic: "Automatic",
};

/** Finds a finding or refuses with "not found". */
function findInsight(state: MockState, id: string) {
  return state.insights.get(id) ?? refuse("not-found", "This finding no longer exists.");
}

/** Withdraws a finding's proposal if it has not been approved. */
function withdrawProposal(state: MockState, insight: Insight, now: number): void {
  const action = insight.proposedActionId ? state.actions.get(insight.proposedActionId) : undefined;
  if (action && actionView(state, action, now).status === "proposed") action.cancelledAt = now;
}

/**
 * Protecting a resource cancels every action on it that has not acted yet
 * (contract section 9): a proposal is withdrawn; an approved budget rule
 * still waiting for its trigger is turned off; a Snapshot & stop in its
 * re-check or snapshot is cancelled before anything is stopped (its
 * re-check sees the protection; during the snapshot `protectedAt` ends it).
 * An approved action is logged as cancelled with the reason; a withdrawn
 * proposal is covered by the "protected" row. Once a stop or a pause has
 * begun acting, it finishes, and its undo stays available.
 */
function cancelActionsOn(state: MockState, machineIds: readonly string[], now: number): void {
  for (const record of state.actions.values()) {
    if (!record.instanceIds.some((id) => machineIds.includes(id))) continue;
    const status = actionView(state, record, now).status;
    if (status === "proposed") {
      record.cancelledAt = now;
    } else if (status === "approved" && isWaitingForTrigger(record)) {
      record.cancelledAt = now;
      record.cancelReason = PROTECTED_MESSAGE;
      const finding = state.insights.get(record.action.insightId);
      if (finding) detachRule(finding, record);
      logEvent(state, {
        ...endedBadlyRow(
          "action-cancelled",
          "Pause rule turned off: the job was protected. Nothing was changed.",
          {
            insightId: record.action.insightId,
            actionId: record.action.id,
            resourceIds: record.instanceIds,
          },
        ),
        at: now,
      });
    } else if (
      status === "running" &&
      record.protectedAt === null &&
      beforeActing(state, record, now)
    ) {
      // The cancellation and its log row are written when the timeline passes this moment.
      record.protectedAt = now;
    }
  }
}

/** True while a running Snapshot & stop is still in its re-check or snapshot step. */
function beforeActing(state: MockState, record: ActionRecord, now: number): boolean {
  if (record.action.type !== "snapshot-and-stop") return false;
  const stop = timelineOf(state, record)?.steps[2];
  return stop === undefined || now < stop.startedAt;
}

/** Hides an open or watched finding until a later time. */
export function snooze(state: MockState, now: number, id: string, until: string): Insight {
  const record = findInsight(state, id);
  const current = insightView(state, record, now);
  if (current.status !== "open" && current.status !== "watching") {
    refuse("conflict", "Only an open finding can be snoozed.");
  }
  if (Date.parse(until) <= now) refuse("invalid-request", "Pick a time in the future.");
  record.insight = { ...record.insight, status: "snoozed", snoozedUntil: until };
  return insightView(state, record, now);
}

/**
 * Dismisses a finding. "actually-busy" mutes it for the "After “actually
 * busy”" setting's days, 7 by default (nothing is trained; it can be
 * un-muted); "not-now" dismisses it. Either way an unapproved proposal is
 * withdrawn and the log records it.
 */
export function dismiss(state: MockState, now: number, id: string, reason: DismissReason): Insight {
  const record = findInsight(state, id);
  const current = insightView(state, record, now);
  if (
    current.status === "resolved" ||
    current.status === "dismissed" ||
    current.status === "muted"
  ) {
    refuse("conflict", "This finding is already closed.");
  }
  withdrawProposal(state, current, now);
  const name =
    state.instances.get(record.insight.resourceIds[0] ?? "")?.instance.name ??
    record.insight.headline;
  const muted = reason === "actually-busy";
  const muteDays = state.settings.idleRule.muteDays;
  record.insight = {
    ...record.insight,
    // Its closed wording, as the Done rows say it (flows F2); a stop does the same.
    headline: muted ? "Dismissed as busy" : "Dismissed for now",
    status: muted ? "muted" : "dismissed",
    mutedUntil: muted ? new Date(now + muteDays * DAY).toISOString() : null,
    dismissReason: reason,
    closedAt: new Date(now).toISOString(),
  };
  logEvent(state, {
    ...dismissedRow(
      state.currentUser,
      reason,
      { name, muteDays },
      {
        insightId: id,
        actionId: record.insight.proposedActionId,
        resourceIds: record.insight.resourceIds,
      },
    ),
    at: now,
  });
  return insightView(state, record, now);
}

/**
 * Marks a resource protected or not: a single machine by its id, or a
 * whole cluster by its cluster id. Protecting it cancels every action on
 * it that has not acted yet and moves its open findings to Watching with
 * the reason.
 */
export function setProtected(state: MockState, now: number, id: string, value: boolean): Instance {
  const records = [...state.instances.values()].filter(
    (record) => record.instance.id === id || record.instance.clusterId === id,
  );
  const first = records[0] ?? refuse("not-found", "This instance no longer exists.");
  const ids = records.map((record) => record.instance.id);
  for (const record of records) {
    record.instance = {
      ...record.instance,
      protected: value,
      protectedBy: value ? state.currentUser : null,
    };
  }
  if (value) {
    cancelActionsOn(state, ids, now);
    for (const insightRecord of state.insights.values()) {
      const insight = insightView(state, insightRecord, now);
      if (
        !insight.resourceIds.some((resourceId) => ids.includes(resourceId)) ||
        (insight.status !== "open" && insight.status !== "watching")
      )
        continue;
      insightRecord.insight = {
        ...insightRecord.insight,
        status: "watching",
        blockedBy: "protected",
        proposedActionId: null,
      };
    }
  }
  logEvent(state, {
    at: now,
    actor: state.currentUser,
    kind: "setting-changed",
    message: `${firstName(state.currentUser)} ${value ? "protected" : "removed protection from"} ${first.instance.name}`,
    refs: { insightId: null, actionId: null, resourceIds: ids },
  });
  return instanceView(state, first, now);
}

/** The thresholds a new budget starts with: the values screen 04.1 draws. */
export const DEFAULT_THRESHOLDS = { warnAtPercent: 80, proposePauseAtPercent: 95 } as const;

/**
 * Changes a budget. The warning must stay below the pause point (screen
 * 04.2). With no budget set (edge case C1), a limit must come first: it
 * creates the budget with the default thresholds, and the forecast appears.
 */
export function updateBudget(
  state: MockState,
  now: number,
  scope: string,
  change: UpdateBudgetRequest,
): Budget {
  const record =
    state.budgets.get(scope) ?? refuse("not-found", "This project has no budget scope.");
  const creating = record.budget.limit === null;
  const limitBefore = record.budget.limit;
  const limit = change.limit ?? record.budget.limit;
  if (limit === null) refuse("invalid-request", "Set a monthly limit first.");
  const warnAtPercent =
    change.warnAtPercent ?? record.budget.warnAtPercent ?? DEFAULT_THRESHOLDS.warnAtPercent;
  const proposePauseAtPercent =
    change.proposePauseAtPercent ??
    record.budget.proposePauseAtPercent ??
    DEFAULT_THRESHOLDS.proposePauseAtPercent;
  if (warnAtPercent >= proposePauseAtPercent) {
    refuse("invalid-request", `Must be below ${proposePauseAtPercent}%.`);
  }
  record.budget = {
    ...record.budget,
    limit,
    warnAtPercent,
    proposePauseAtPercent,
    hardStopEnabled: change.hardStopEnabled ?? record.budget.hardStopEnabled,
  };
  const who = firstName(state.currentUser);
  logEvent(state, {
    at: now,
    actor: state.currentUser,
    kind: "setting-changed",
    message: creating
      ? `${who} set a monthly budget of ${dollars(limit)}`
      : limitBefore !== null && limit > limitBefore
        ? `${who} raised the budget to ${dollars(limit)}`
        : `${who} changed the budget guardrails`,
    refs: { insightId: null, actionId: null, resourceIds: [record.budget.id] },
  });
  followBudgetChange(state, record, limitBefore, now);
  return budgetView(state, record, now);
}

/** Changes the autonomy level of one action type. "Automatic" is refused for what cannot be undone. */
export function updateAutonomy(
  state: MockState,
  now: number,
  actionType: ActionType,
  level: AutonomyLevel,
): AutonomySetting {
  const current = state.autonomy.get(actionType) ?? refuse("not-found", "Unknown action type.");
  // Deleting storage can't be undone: Suggest only, always (agent-behavior.md, section 3).
  if (actionType === "delete-storage" && level !== "suggest-only") {
    refuse("blocked-by-rule", "Deleting storage can’t be undone, so Guardian only suggests it.");
  }
  const next = { ...current, level };
  state.autonomy.set(actionType, next);
  logEvent(state, {
    at: now,
    actor: state.currentUser,
    kind: "setting-changed",
    message: `${firstName(state.currentUser)} switched “${AUTONOMY_ROW[actionType]}” to ${LEVEL_WORD[level]}`,
    refs: { insightId: null, actionId: null, resourceIds: [] },
  });
  return next;
}
