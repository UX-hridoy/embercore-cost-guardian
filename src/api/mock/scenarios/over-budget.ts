/**
 * Scenario "over-budget" (edge case C6; screen 01.10, "Over budget, hard
 * stop off"). Monday morning, but finetune-llama-70b started on Saturday
 * 15 Nov at 08:40, so this month's spend is $10,012.40: over the $10,000
 * limit by $12.40. Hard stop is off, so nothing was stopped; Guardian keeps
 * warning and proposes a graceful stop ("Review & pause").
 */
import type { MockState } from "../state";
import {
  buildMondayMorning,
  mondayBudgetFinding,
  spendPassedAt,
  MONDAY_FIGURES,
} from "./monday-morning";

/** finetune-llama-70b's spend this month: about 215.4 h × $15.92. */
export const OVER_BUDGET_FINETUNE_CENTS = 342_919;
/** $10,012.40 at 08:04. */
export const OVER_BUDGET_SPENT_CENTS =
  MONDAY_FIGURES.spentCents - MONDAY_FIGURES.ledgerCents.clu_03 + OVER_BUDGET_FINETUNE_CENTS;

/** Builds the over-budget state. */
export function buildOverBudget(): MockState {
  const detectedAt = spendPassedAt(OVER_BUDGET_SPENT_CENTS, MONDAY_FIGURES.limit * 100);
  return buildMondayMorning({
    scenarioId: "over-budget",
    finetune: { facts: { startedAt: "2025-11-15T08:40:00Z" } },
    budget: { ledgerCents: { clu_03: OVER_BUDGET_FINETUNE_CENTS } },
    budgetFinding: mondayBudgetFinding({ headline: "Budget is over its limit", detectedAt }),
    budgetLogMessage: "Budget is over its limit",
  });
}
