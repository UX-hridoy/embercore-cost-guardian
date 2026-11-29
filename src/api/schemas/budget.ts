import { z } from "zod";

import { id, isoDate, isoDateTime, percent, usd } from "./common";

/** The length of a budget period. */
export const budgetPeriodSchema = z.enum(["daily", "weekly", "monthly"]);

/**
 * One day of spend. Today is the last entry, with `complete: false`; its
 * amount keeps growing until the day ends.
 */
export const dailySpendSchema = z.object({
  date: isoDate,
  amount: usd,
  complete: z.boolean(),
});

/** One resource's spend this period: a cluster id, or an instance id for a single machine. */
export const resourceSpendSchema = z.object({
  resourceId: id,
  amount: usd,
});

/**
 * A spending limit and where spend stands against it (data contract,
 * section 3). With no budget set (edge case C1), `limit`, `warnAtPercent`,
 * `proposePauseAtPercent` and `forecastLimitReachedAt` are null; the spend
 * fields are still filled.
 */
export const budgetSchema = z
  .object({
    id,
    /** What the budget covers: "project:llm-research". */
    scope: z.string().min(1).max(128),
    /** Dollars per period; null when no budget is set. */
    limit: z.number().positive().nullable(),
    period: budgetPeriodSchema,
    spentToDate: usd,
    /** Dollars per hour for everything running now. */
    burnRatePerHour: usd,
    /** When spend reaches the limit at the current rate; null if not this period. */
    forecastLimitReachedAt: isoDateTime.nullable(),
    warnAtPercent: percent.nullable(),
    proposePauseAtPercent: percent.nullable(),
    hardStopEnabled: z.boolean(),
    /** This period's spend per resource, largest first. Adds up to `spentToDate`. */
    spendByResource: z.array(resourceSpendSchema),
    /** Dollars saved this period by Guardian's completed actions. */
    savedThisPeriod: usd,
    periodStart: isoDateTime,
    periodDays: z.number().int().min(1).max(31),
    dailySpend: z.array(dailySpendSchema),
  })
  .superRefine((budget, context) => {
    // No budget: no thresholds and no forecast. A budget: both thresholds.
    const unset = budget.limit === null;
    if (
      (budget.warnAtPercent === null) !== unset ||
      (budget.proposePauseAtPercent === null) !== unset
    ) {
      context.addIssue({
        code: "custom",
        path: ["limit"],
        message: "The thresholds are null exactly when no limit is set.",
      });
    }
    if (unset && budget.forecastLimitReachedAt !== null) {
      context.addIssue({
        code: "custom",
        path: ["forecastLimitReachedAt"],
        message: "There is no forecast without a budget.",
      });
    }
    // Only the last day of the list can still be running.
    budget.dailySpend.forEach((day, index) => {
      if (!day.complete && index !== budget.dailySpend.length - 1) {
        context.addIssue({
          code: "custom",
          path: ["dailySpend", index, "complete"],
          message: "Only the last day can be incomplete.",
        });
      }
    });
    // The per-resource spend is the whole spend, split, largest first.
    const cents = budget.spendByResource.map((entry) => Math.round(entry.amount * 100));
    if (cents.reduce((sum, value) => sum + value, 0) !== Math.round(budget.spentToDate * 100)) {
      context.addIssue({
        code: "custom",
        path: ["spendByResource"],
        message: "Spend by resource must add up to spentToDate.",
      });
    }
    if (cents.some((value, index) => index > 0 && value > (cents[index - 1] ?? 0))) {
      context.addIssue({
        code: "custom",
        path: ["spendByResource"],
        message: "Spend by resource is listed largest first.",
      });
    }
    if (budget.dailySpend.length > budget.periodDays) {
      context.addIssue({
        code: "custom",
        path: ["dailySpend"],
        message: "More days of spend than the period has.",
      });
    }
  });

export type BudgetPeriod = z.infer<typeof budgetPeriodSchema>;
export type ResourceSpend = z.infer<typeof resourceSpendSchema>;
export type DailySpend = z.infer<typeof dailySpendSchema>;
export type Budget = z.infer<typeof budgetSchema>;
/** A budget with its limit set: what the pace and share figures need. */
export type BudgetWithLimit = Budget & {
  limit: number;
  warnAtPercent: number;
  proposePauseAtPercent: number;
};
