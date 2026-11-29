/**
 * Proposing again after an undo (contract section 9). The undone finding
 * waits in Watching, blocked by "just-started" for 30 minutes; if the
 * resource then stays idle for a full `idleForHours`, Guardian proposes
 * the same stop again with a new action. While Guardian is paused the
 * proposal is held, and made when it resumes, as other new findings are.
 */
import type { Insight } from "../schemas";
import { JUST_STARTED_MS, blockerFor } from "./agent";
import { isRunningAt } from "./billing";
import { logEvent } from "./log";
import { proposedRow } from "./log-rows";
import type { ActionRecord, InsightRecord, MockState } from "./state";
import { costSoFarAt, dataAgeMinutes, machinesOf } from "./views";

const HOUR = 3_600_000;
const iso = (time: number) => new Date(time).toISOString();

/**
 * True when the machines still run, have not woken up, and none of the
 * agent's blockers applies at a moment (protected, recent activity, stale
 * data and the rest, as for any proposal).
 */
function stillIdleAt(state: MockState, record: ActionRecord, at: number): boolean {
  const machines = machinesOf(state, record);
  if (!machines.every((m) => isRunningAt(m, at) && (m.busyFrom === null || m.busyFrom > at))) {
    return false;
  }
  const lastActivity = machines.map((m) => m.lastActivityAt ?? Number.NEGATIVE_INFINITY);
  const blocker = blockerFor({
    instances: machines.map((m) => m.instance),
    evidence: [],
    dataAgeMinutes: dataAgeMinutes(state, at),
    staleAfterMinutes: state.settings.idleRule.staleAfterMinutes,
    lastActivityAt:
      Math.max(...lastActivity) === Number.NEGATIVE_INFINITY ? null : Math.max(...lastActivity),
    now: at,
  });
  return blocker === null;
}

/** A copy of the undone action as a fresh proposal with a new id, without planned failures. */
function repeatedAction(state: MockState, from: ActionRecord): ActionRecord {
  state.nextActionNumber += 1;
  const id = `act_${state.nextActionNumber}`;
  return {
    action: { ...from.action, id, status: "proposed", steps: [], undoSteps: [], attempt: 1 },
    instanceIds: [...from.instanceIds],
    plan: {
      ...from.plan,
      failure: null,
      race: null,
      undo: { ...from.plan.undo, failure: null },
    },
    approvedAt: null,
    approvedBy: null,
    attempt: 1,
    attemptStartedAt: null,
    triggeredAt: null,
    skipSnapshot: false,
    withoutSnapshot: false,
    cancelledAt: null,
    cancelReason: null,
    protectedAt: null,
    undoRequests: [],
    recheckResult: null,
    applied: new Set(),
  };
}

/** Moves one undone finding along: unblocked after 30 minutes, proposed again once sure. */
function settleOne(state: MockState, record: InsightRecord, now: number): void {
  const pending = record.reproposal;
  if (!pending) return;
  const { insight } = record;
  // Snoozed, dismissed or otherwise moved on: nothing to propose.
  if (insight.status !== "watching") {
    record.reproposal = null;
    return;
  }
  const unblockAt = pending.undoneAt + JUST_STARTED_MS;
  if (now < unblockAt) return;
  if (insight.blockedBy === "just-started") record.insight = { ...insight, blockedBy: null };

  const due = unblockAt + state.settings.idleRule.idleForHours * HOUR;
  if (now < due || state.settings.paused) return;
  const at = Math.max(due, state.settings.resumedAt ?? Number.NEGATIVE_INFINITY);
  const from = state.actions.get(pending.fromActionId);
  if (!from || !stillIdleAt(state, from, at)) return;

  const action = repeatedAction(state, from);
  state.actions.set(action.action.id, action);
  const idleSince = iso(pending.undoneAt);
  const evidence = insight.evidence.map((signal) => ({ ...signal, from: idleSince, to: iso(at) }));
  const next: Insight = {
    ...record.insight,
    status: "open",
    blockedBy: null,
    evidence,
    idleSince,
    detectedAt: iso(at),
    proposedActionId: action.action.id,
  };
  record.insight = next;
  record.costAtStart = 0;
  record.accruesFrom = pending.undoneAt;
  record.accrues = true;
  record.reproposal = null;

  const machines = machinesOf(state, action);
  logEvent(state, {
    ...proposedRow(
      machines,
      {
        idleFor: at - pending.undoneAt,
        confidence: next.confidence ?? "high",
        wasted: costSoFarAt(state, record, at),
      },
      { insightId: next.id, actionId: action.action.id, resourceIds: next.resourceIds },
    ),
    at,
  });
}

/** Brings every finding waiting after an undo up to `now`. */
export function settleReproposals(state: MockState, now: number): void {
  for (const record of state.insights.values()) settleOne(state, record, now);
}
