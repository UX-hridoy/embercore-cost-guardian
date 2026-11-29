/**
 * Scenarios "budget-day" and "budget-day-no-checkpoint" (edge cases C4 and
 * C5). Monday morning, but finetune-llama-70b started on Sunday 16 Nov
 * instead of Thursday 20th, so this month's spend is $9,577.23: past the
 * 95% pause point of the $10,000 budget. The budget finding proposes a
 * graceful stop of finetune-llama-70b, the most expensive unprotected job.
 *
 * - budget-day: its last checkpoint is known, saved 12 minutes ago.
 * - budget-day-no-checkpoint: Guardian can't see where it saves progress.
 */
import type { MockState } from "../state";
import {
  buildMondayMorning,
  mondayBudgetFinding,
  spendPassedAt,
  MONDAY_FIGURES,
} from "./monday-morning";

/** finetune-llama-70b's start in this scenario: 188.07 hours before 08:04. */
const STARTED_AT = "2025-11-16T12:00:00Z";
/** Its spend this month: 188.07 h × $15.92. */
export const BUDGET_DAY_FINETUNE_CENTS = 299_402;
/** The whole month's spend at 08:04: Monday's, with finetune's larger share. */
export const BUDGET_DAY_SPENT_CENTS =
  MONDAY_FIGURES.spentCents - MONDAY_FIGURES.ledgerCents.clu_03 + BUDGET_DAY_FINETUNE_CENTS;
/** The pause point: 95% of $10,000. */
const PAUSE_AT = 9_500;

/** Builds a budget day, with or without a known checkpoint. */
function buildBudgetDay(scenarioId: string, checkpointKnown: boolean): MockState {
  const detectedAt = spendPassedAt(BUDGET_DAY_SPENT_CENTS, PAUSE_AT * 100);
  const state = buildMondayMorning({
    scenarioId,
    finetune: {
      facts: {
        startedAt: STARTED_AT,
        ...(checkpointKnown ? {} : { checkpointPath: null, lastCheckpointAt: null }),
      },
    },
    budget: { ledgerCents: { clu_03: BUDGET_DAY_FINETUNE_CENTS } },
    budgetFinding: mondayBudgetFinding({ headline: "Budget passed 95%", detectedAt }),
    budgetLogMessage: "Budget passed 95%",
  });
  // Spend is already past the rule's trigger, so approving it starts the stop at once.
  return state;
}

/** The budget day with a known checkpoint. */
export const buildBudgetDayCheckpoint = () => buildBudgetDay("budget-day", true);

/** The budget day without one. */
export const buildBudgetDayNoCheckpoint = () => buildBudgetDay("budget-day-no-checkpoint", false);

/**
 * Scenario "budget-rule-no-checkpoint" (edge case C5, screen 03.2):
 * Monday morning as it is, at 82% of the budget, but Guardian can't see
 * where finetune-llama-70b saves its progress. The pause rule waits for
 * $9,500, so "Nothing happens until spend reaches $9,500" stays true.
 */
export const buildBudgetRuleNoCheckpoint = (): MockState =>
  buildMondayMorning({
    scenarioId: "budget-rule-no-checkpoint",
    finetune: { facts: { checkpointPath: null, lastCheckpointAt: null } },
  });
