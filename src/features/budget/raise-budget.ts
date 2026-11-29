/**
 * "Raise the budget" (board 06.1) as plain data: reading what a person
 * typed, the limit Guardian suggests, and what the new limit would change
 * (when the money runs out, where the warn and pause points move).
 *
 * The form input is checked here with Zod before anything is sent; the
 * data layer checks it again (`updateBudget`'s request schema).
 */
import { z } from "zod";

import { projectedSpendAtPeriodEnd, type BudgetWithLimit } from "@/api";
import type { KeyValueIcon } from "@/components/guardian/key-value-row/key-value-row";

import {
  formatAroundMoney,
  formatForecastPhrase,
  formatMonth,
  formatWholeMoney,
} from "../shared/format";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** Suggested limits are whole thousands. */
const STEP = 1000;
/** The largest limit the data layer accepts. */
const MAX_LIMIT = 100_000_000;

/** One row of "what changes", as a Key Value Row takes it. */
export type RaiseRow = { icon: KeyValueIcon; label: string; value: string };

/**
 * The typed limit: "$14,000", "14000" or "14,000.50". Dollar signs, commas
 * and spaces are ignored. It must be more than the current limit: this
 * dialog only raises (lowering belongs to the Guardrails page).
 */
export function limitSchema(current: number) {
  return z
    .string()
    .trim()
    .min(1, "Enter a monthly limit.")
    .transform((text) => text.replace(/[$,\s]/g, ""))
    .refine((text) => /^\d+(\.\d{1,2})?$/.test(text), "Enter an amount in dollars, like $14,000.")
    .transform(Number)
    .refine(
      (amount) => amount > current,
      `Enter more than the current ${formatWholeMoney(current)}.`,
    )
    .refine((amount) => amount <= MAX_LIMIT, `Enter ${formatWholeMoney(MAX_LIMIT)} or less.`);
}

/** Reads the typed limit: the amount, or the reason it cannot be used. */
export function parseLimit(
  text: string,
  current: number,
): { ok: true; limit: number } | { ok: false; error: string } {
  const parsed = limitSchema(current).safeParse(text);
  return parsed.success
    ? { ok: true, limit: parsed.data }
    : { ok: false, error: parsed.error.issues[0]?.message ?? "Enter a monthly limit." };
}

/**
 * The limit the dialog starts with: the smallest whole thousand whose
 * pause point stays above where this month's spend is heading, so the rule
 * would not trigger at the current rate ($14,000 on Monday: the month ends
 * around $13,230, and 95% of $14,000 is $13,300). Never less than a
 * thousand above the current limit.
 */
export function suggestedLimit(budget: BudgetWithLimit, now: number): number {
  const projected = projectedSpendAtPeriodEnd(budget, now);
  const pauseShare = budget.proposePauseAtPercent / 100;
  const needed = Math.ceil(projected / pauseShare / STEP) * STEP;
  return Math.max(needed, Math.floor(budget.limit / STEP) * STEP + STEP);
}

/** When spend would reach a limit at the current rate, or null when not this period. */
function reachedAt(budget: BudgetWithLimit, limit: number, now: number): number | null {
  const left = limit - budget.spentToDate;
  if (left <= 0) return now;
  if (budget.burnRatePerHour <= 0) return null;
  const at = now + (left / budget.burnRatePerHour) * HOUR;
  const end = Date.parse(budget.periodStart) + budget.periodDays * DAY;
  return at < end ? at : null;
}

/** What a new limit changes: when the money runs out, and where the warn and pause points move. */
export function raiseRows(budget: BudgetWithLimit, limit: number, now: number): RaiseRow[] {
  const at = reachedAt(budget, limit, now);
  const point = (percent: number, of: number) => formatWholeMoney(Math.round((of * percent) / 100));
  return [
    {
      icon: "save",
      label: "Runs out",
      value:
        at === null
          ? `Not this month. ${formatMonth(budget.periodStart)} ends ${formatAroundMoney(projectedSpendAtPeriodEnd(budget, now))}`
          : `Around ${formatForecastPhrase(at, now)}`,
    },
    {
      icon: "time",
      label: "Warn",
      value: `Moves from ${point(budget.warnAtPercent, budget.limit)} to ${point(budget.warnAtPercent, limit)}`,
    },
    {
      icon: "time",
      label: "Pause",
      value: `Moves from ${point(budget.proposePauseAtPercent, budget.limit)} to ${point(budget.proposePauseAtPercent, limit)}`,
    },
  ];
}
