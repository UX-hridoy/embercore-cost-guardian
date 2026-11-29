/**
 * The left half of the Budget card (Figma 04.1): Spent, Limit and Used,
 * the Threshold Track and the forecast. These show what is saved, not the
 * draft, so 04.2 still reads $10,000 while $14,000 is typed; after saving
 * (04.3) they move with the new limit.
 */
import { hasBudgetLimit, percentUsed, projectedSpendAtPeriodEnd, type Budget } from "@/api";
import type { ThresholdTrackProps } from "@/components/guardian/threshold-track/threshold-track";

import { periodEnd } from "../../dashboard/model/budget-period";
import {
  formatAroundMoney,
  formatClock,
  formatMoney,
  formatMonth,
  formatMonthDay,
  formatPercent,
  formatWeekday,
  formatWholeMoney,
} from "../../shared/format";

export type BudgetCardView = {
  /** "Project llm-research · resets Dec 1". */
  meta: string;
  metrics: { label: string; value: string }[];
  /** The Threshold Track, or null with no budget set. */
  track: Omit<ThresholdTrackProps, "className"> | null;
  /** The forecast callout. */
  forecast: { label: string; message: string };
};

/** What the Budget card shows for the saved budget. */
export function budgetCardView(budget: Budget, project: string, now: number): BudgetCardView {
  const meta = `Project ${project} · resets ${formatMonthDay(periodEnd(budget))}`;
  if (!hasBudgetLimit(budget)) {
    return {
      meta,
      metrics: [
        { label: "Spent", value: formatMoney(budget.spentToDate) },
        { label: "Limit", value: "Not set" },
        { label: "Used", value: "—" },
      ],
      track: null,
      // Edge case C1's words.
      forecast: { label: "Forecast", message: "Set a budget to get a forecast." },
    };
  }

  const used = percentUsed(budget);
  const hardStop = budget.hardStopEnabled ? "Hard stop on" : "Hard stop off";
  const warn = formatPercent(budget.warnAtPercent);
  const pause = formatPercent(budget.proposePauseAtPercent);
  const limit = formatWholeMoney(budget.limit);
  const forecast = budget.forecastLimitReachedAt;
  const rate = formatMoney(budget.burnRatePerHour);

  let message: string;
  if (budget.spentToDate > budget.limit) {
    message = `Over the limit by ${formatMoney(budget.spentToDate - budget.limit)}.`;
  } else if (forecast) {
    message = `Runs out around ${formatWeekday(forecast)} ${formatClock(forecast)} at the current ${rate} an hour.`;
  } else if (budget.burnRatePerHour > 0) {
    message = `Lasts the month. ${formatMonth(budget.periodStart)} ends ${formatAroundMoney(projectedSpendAtPeriodEnd(budget, now))} at the current rate.`;
  } else {
    message = "Lasts the month. Nothing is running, so spend stays where it is.";
  }

  return {
    meta,
    metrics: [
      { label: "Spent", value: formatMoney(budget.spentToDate) },
      { label: "Limit", value: formatMoney(budget.limit) },
      { label: "Used", value: formatPercent(used) },
    ],
    track: {
      spent: budget.spentToDate,
      budget: budget.limit,
      warn: { percent: budget.warnAtPercent, label: `Warn ${warn}` },
      pause: { percent: budget.proposePauseAtPercent, label: `Pause ${pause}` },
      startLabel: formatWholeMoney(0),
      endLabel: `${limit} · ${hardStop}`,
      label: "Budget used",
      valueText: `${formatPercent(used)} of ${limit} used; warns at ${warn}, proposes a pause at ${pause}; ${hardStop.toLowerCase()}.`,
    },
    forecast: { label: "Forecast", message },
  };
}
