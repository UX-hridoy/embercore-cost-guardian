/**
 * The budget rule's lifecycle after a person changes something (contract
 * section 9, the rules "built with the screens in Phase 5"):
 *
 * - **Turning a budget rule off.** The budget finding stays open and
 *   Guardian proposes a fresh rule at once, so it can be turned on again.
 * - **Raising the budget while a rule waits.** The trigger follows the
 *   percentage: it becomes `proposePauseAtPercent` of the new limit. A rule
 *   still only proposed follows it too, so its steps never name an old amount.
 * - **Budget raised (edge case C11).** An open budget finding whose forecast
 *   no longer reaches the new limit closes itself as `budget-raised`, with
 *   the limit before; its unapproved proposal is withdrawn.
 */
import type { BudgetRecord, ActionRecord, MockState } from "./state";
import { budgetView } from "./budget-view";
import { gracefulStopPlan } from "./agent";
import { logEvent } from "./log";
import { actionView, isWaitingForTrigger } from "./views";
import { dollars } from "./words";

const iso = (time: number) => new Date(time).toISOString();
const roundToCent = (amount: number) => Math.round(amount * 100) / 100;

/** The spend at which a rule pauses the job: the pause point of the budget's limit. */
export function triggerSpendFor(budget: BudgetRecord["budget"]): number | null {
  if (budget.limit === null || budget.proposePauseAtPercent === null) return null;
  return roundToCent((budget.limit * budget.proposePauseAtPercent) / 100);
}

/** A copy of a budget rule as a fresh proposal with a new id and the given trigger. */
function freshRule(state: MockState, from: ActionRecord, triggerSpend: number): ActionRecord {
  state.nextActionNumber += 1;
  const id = `act_${state.nextActionNumber}`;
  return {
    action: { ...from.action, id, status: "proposed", steps: [], undoSteps: [], attempt: 1 },
    instanceIds: [...from.instanceIds],
    plan: { ...gracefulStopPlan(triggerSpend), stepSeconds: from.plan.stepSeconds },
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

/**
 * After a waiting rule was turned off: the finding proposes the same pause
 * again with a new action, at the budget's current pause point.
 */
export function proposeAgainAfterTurnOff(state: MockState, turnedOff: ActionRecord): void {
  const finding = state.insights.get(turnedOff.action.insightId);
  const budget = [...state.budgets.values()][0];
  if (!finding || finding.insight.status !== "open" || !budget) return;
  const trigger = triggerSpendFor(budget.budget) ?? turnedOff.plan.triggerSpend;
  if (trigger === null) return;
  const next = freshRule(state, turnedOff, trigger);
  state.actions.set(next.action.id, next);
  // The proposal has no log row of its own (screen 05.1); the turn-off row says what happened.
  finding.insight = { ...finding.insight, proposedActionId: next.action.id };
}

/**
 * Applies a budget change to the budget findings and their rules. Call it
 * after the budget's settings changed, with the limit it had before.
 */
export function followBudgetChange(
  state: MockState,
  record: BudgetRecord,
  limitBefore: number | null,
  now: number,
): void {
  const trigger = triggerSpendFor(record.budget);
  const forecast = budgetView(state, record, now).forecastLimitReachedAt;
  for (const finding of state.insights.values()) {
    const { insight } = finding;
    if (insight.type !== "budget-forecast" || insight.status !== "open") continue;
    const action = insight.proposedActionId ? state.actions.get(insight.proposedActionId) : null;
    const status = action ? actionView(state, action, now).status : null;

    // The trigger follows the percentage, for a waiting rule and for a proposal.
    if (action && trigger !== null && (status === "proposed" || isWaitingForTrigger(action))) {
      action.plan = { ...action.plan, triggerSpend: trigger };
      action.action = { ...action.action, trigger: { atSpend: trigger } };
    }

    // The limit is no longer reached this period: the finding closes itself (C11).
    const raised =
      limitBefore !== null && record.budget.limit !== null && record.budget.limit > limitBefore;
    if (!raised || forecast !== null) continue;
    if (action && status === "proposed") action.cancelledAt = now;
    finding.insight = {
      ...insight,
      status: "resolved",
      resolvedReason: "budget-raised",
      headline: `Budget raised to ${dollars(record.budget.limit ?? 0)}`,
      limitBefore,
      closedAt: iso(now),
    };
    logEvent(state, {
      at: now,
      actor: "guardian",
      kind: "insight-resolved",
      message: `Resolved: budget raised to ${dollars(record.budget.limit ?? 0)}`,
      refs: {
        insightId: insight.id,
        actionId: action?.action.id ?? null,
        resourceIds: insight.resourceIds,
      },
    });
  }
}
