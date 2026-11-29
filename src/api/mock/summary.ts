/**
 * The "This month" card of the Activity page (screen 05.1), worked out
 * from the findings and actions of the current budget period, never stored.
 */
import type { ActivitySummary } from "../schemas";
import { budgetView, savedByWeek } from "./budget-view";
import { refuse } from "./refusal";
import type { MockState } from "./state";
import { actionView, insightView } from "./views";

/** The current period's summary at `now`. */
export function activitySummary(state: MockState, now: number): ActivitySummary {
  const record =
    [...state.budgets.values()][0] ?? refuse("not-found", "This project has no budget period.");
  const periodStart = Date.parse(record.budget.periodStart);

  // Actions that ran to the end this period, including stops undone later.
  const taken = [...state.actions.values()]
    .map((action) => actionView(state, action, now))
    .filter(
      (action) =>
        action.executedAt !== null &&
        Date.parse(action.executedAt) >= periodStart &&
        Date.parse(action.executedAt) <= now,
    );
  const insights = [...state.insights.values()].map((insight) => insightView(state, insight, now));

  return {
    periodStart: record.budget.periodStart,
    saved: budgetView(state, record, now).savedThisPeriod,
    savedByWeek: savedByWeek(state, record, now),
    savedPreviousPeriod:
      record.savedPreviousPeriodCents === null ? null : record.savedPreviousPeriodCents / 100,
    actionsTaken: taken.length,
    approved: taken.filter((action) => action.approvedBy !== null).length,
    automatic: taken.filter((action) => action.approvedBy === null).length,
    undone: taken.filter((action) => action.status === "undone").length,
    stoppedIdleClusters: taken.filter((action) => action.type === "snapshot-and-stop").length,
    pausedJobsAtBudget: taken.filter((action) => action.type === "graceful-stop-job").length,
    mutedAsBusy: insights.filter((insight) => insight.dismissReason === "actually-busy").length,
  };
}
