/**
 * Scenario "no-budget" (edge case C1; screen 01.10, "No budget set").
 * Monday morning without a limit: `getBudget` answers with `limit: null`
 * and Monday's spend, so there is no pace, forecast or budget finding.
 * "Set a budget" (`updateBudget` with a limit) creates it. The idle
 * cluster is still there.
 */
import type { MockState } from "../state";
import { buildMondayMorning } from "./monday-morning";

/** Builds the no-budget state. */
export function buildNoBudget(): MockState {
  return buildMondayMorning({ scenarioId: "no-budget", budget: null });
}
