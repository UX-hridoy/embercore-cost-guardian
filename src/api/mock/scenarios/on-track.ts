/**
 * Scenario "on-track" (edge case C2). Monday morning, but Sam raised the
 * budget to $14,000 at 07:30 (the "Raise budget" dialog of 06.1). Spend is
 * 59%, under the 80% warning, and November ends near $13,230 at the
 * current rate, so no limit is forecast. The budget finding closed itself:
 * "budget-raised" (edge case C11).
 */
import type { MockState } from "../state";
import { CURRENT_USER } from "./build";
import { MONDAY_FIGURES, buildMondayMorning, mondayBudgetFinding } from "./monday-morning";
import { minutesAgo } from "./timeline";

/** The raised limit (screens 04.3 and 06.1). */
export const ON_TRACK_LIMIT = 14_000;
const RAISED_AT = minutesAgo(34);

/** Builds the on-track state. */
export function buildOnTrack(): MockState {
  const iso = new Date(RAISED_AT).toISOString();
  return buildMondayMorning({
    scenarioId: "on-track",
    budget: { limit: ON_TRACK_LIMIT },
    budgetFinding: mondayBudgetFinding({
      status: "resolved",
      resolvedReason: "budget-raised",
      limitBefore: MONDAY_FIGURES.limit,
      closedAt: RAISED_AT,
    }),
    extra: {
      activity: [
        {
          id: "evt_251",
          timestamp: iso,
          actor: CURRENT_USER,
          kind: "setting-changed",
          message: "Sam raised the budget to $14,000",
          refs: { insightId: null, actionId: null, resourceIds: ["bud_01"] },
        },
        {
          id: "evt_252",
          timestamp: iso,
          actor: "guardian",
          kind: "insight-resolved",
          message: "Resolved: budget raised to $14,000",
          refs: { insightId: "ins_20a", actionId: null, resourceIds: ["bud_01"] },
        },
      ],
    },
  });
}
