/**
 * Figures the data contract says are worked out, not stored. Pure
 * functions of validated data, so a real backend never has to send them
 * and every screen works them out the same way.
 */
import type { Budget, BudgetWithLimit, DailySpend, Insight } from "./schemas";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** One projected day of the budget period. Always shown as "around", never as recorded spend. */
export type ForecastDay = {
  date: string;
  /** The burn rate × 24 hours. */
  amount: number;
};

/**
 * True when a limit is set. With no budget (edge case C1) there is no pace,
 * share used or forecast, so those functions take only a budget that
 * passes this check:
 *
 *   if (hasBudgetLimit(budget)) showPace(paceMultiple(budget));
 */
export function hasBudgetLimit(budget: Budget): budget is BudgetWithLimit {
  return (
    budget.limit !== null && budget.warnAtPercent !== null && budget.proposePauseAtPercent !== null
  );
}

/** The budget spread evenly over the period: $10,000 ÷ 30 = $333.33… a day. */
export function dailyPace(budget: BudgetWithLimit): number {
  return budget.limit / budget.periodDays;
}

/**
 * One amount per remaining day of the period after today, each the burn
 * rate × 24 hours (data contract, "Forecast days"). Today's remaining hours
 * are not added to today. No forecast when nothing is running (edge case
 * C10) or when no budget is set (C1).
 */
export function forecastDays(budget: Budget): ForecastDay[] {
  if (budget.burnRatePerHour <= 0 || !hasBudgetLimit(budget)) return [];
  const start = Date.parse(budget.periodStart);
  const recorded = budget.dailySpend.length;
  const amount = Math.round(budget.burnRatePerHour * 24 * 100) / 100;
  return Array.from({ length: Math.max(0, budget.periodDays - recorded) }, (_, index) => ({
    date: new Date(start + (recorded + index) * DAY).toISOString().slice(0, 10),
    amount,
  }));
}

/**
 * How today's rate compares with the pace: (burn rate × 24) ÷ daily pace.
 * $748.80 ÷ $333.33 = 2.2× on Monday morning. 0 with no budget pace.
 */
export function paceMultiple(budget: BudgetWithLimit): number {
  const pace = dailyPace(budget);
  return pace > 0 ? (budget.burnRatePerHour * 24) / pace : 0;
}

/** Share of the budget spent, 0 to 100 or more: 82.4 on Monday morning. */
export function percentUsed(budget: BudgetWithLimit): number {
  return (budget.spentToDate / budget.limit) * 100;
}

/** What is left before the limit; negative when over budget. */
export function amountLeft(budget: BudgetWithLimit): number {
  return Math.round((budget.limit - budget.spentToDate) * 100) / 100;
}

/**
 * Where spend ends the period if the current rate holds: spend so far plus
 * the burn rate for every hour left ($22,790 on the all-clear screen).
 */
export function projectedSpendAtPeriodEnd(budget: BudgetWithLimit, now: number): number {
  const end = Date.parse(budget.periodStart) + budget.periodDays * DAY;
  const hoursLeft = Math.max(0, (end - now) / HOUR);
  return budget.spentToDate + budget.burnRatePerHour * hoursLeft;
}

/** Today's entry of the daily spend, if the period has one. */
export function todaySpend(budget: Budget): DailySpend | undefined {
  const last = budget.dailySpend.at(-1);
  return last && !last.complete ? last : undefined;
}

/** How many of the five idle signals agree: what the Confidence meter shows. */
export function agreeingSignals(insight: Insight): number {
  return insight.evidence.filter((signal) => signal.passes === true).length;
}
