import { z } from "zod";

import { email, id, isoDate, isoDateTime, usd } from "./common";

/**
 * What happened. "action-step" is one step of an approved action finishing
 * (re-checked, snapshot saved, stopped); "action-completed" is its last.
 * "action-cancelled" is a re-check that found a reason not to act, or a
 * withdrawn proposal; "insight-resolved" is a finding that closed itself.
 */
export const activityKindSchema = z.enum([
  "insight-created",
  "action-proposed",
  "action-approved",
  "action-step",
  "action-completed",
  "action-failed",
  "action-cancelled",
  "action-undone",
  "insight-dismissed",
  "insight-resolved",
  "setting-changed",
]);

/** Who did it: the agent, the platform, or a person (by email). */
export const actorSchema = z.union([z.literal("guardian"), z.literal("system"), email]);

/**
 * The money a row is about (screen 05.1's right column), as a number: the
 * screen formats it. "saves" is billing that stopped ("−$8.97/hr"),
 * "costs" a new cost ("$0.40/day"), "wasted" what idling cost ("$17.94 wasted").
 */
export const activityAmountSchema = z.object({
  usd,
  /** Per hour, per day, or a one-off total (null). */
  per: z.enum(["hour", "day"]).nullable(),
  effect: z.enum(["saves", "costs", "wasted"]),
});

/** One row in the activity log (data contract, section 6). */
export const activityEventSchema = z.object({
  id,
  timestamp: isoDateTime,
  actor: actorSchema,
  kind: activityKindSchema,
  /** Plain English: "Sam approved: snapshot & stop 3 H100s". */
  message: z.string().min(1).max(240),
  /** The second line, plain English: "us-east · took 1 min 54 s". null when there is none. */
  detail: z.string().min(1).max(240).nullable(),
  amount: activityAmountSchema.nullable(),
  /** Links to the related items. */
  refs: z.object({
    insightId: id.nullable(),
    actionId: id.nullable(),
    resourceIds: z.array(id),
  }),
});

/** The log, newest first. */
export const activityListSchema = z.array(activityEventSchema);

/** One week of money saved: the week starting on `weekStart` (day 1, 8, 15, 22, 29 of the period). */
export const weeklySavingSchema = z.object({ weekStart: isoDate, amount: usd });

/**
 * The "This month" card of screen 05.1, worked out from the findings and
 * actions of the current budget period.
 */
export const activitySummarySchema = z
  .object({
    periodStart: isoDateTime,
    /** The same figure as the budget's `savedThisPeriod`. */
    saved: usd,
    /** The weeks of the period so far, oldest first. They add up to `saved`. */
    savedByWeek: z.array(weeklySavingSchema),
    /** Saved in the whole previous period (October), for "+18% vs October". null when there was none. */
    savedPreviousPeriod: usd.nullable(),
    /** Actions that ran to the end this period: approved by a person, or automatic. */
    actionsTaken: z.number().int().nonnegative(),
    approved: z.number().int().nonnegative(),
    automatic: z.number().int().nonnegative(),
    /** Stops undone this period. */
    undone: z.number().int().nonnegative(),
    /** Completed Snapshot & stop actions. */
    stoppedIdleClusters: z.number().int().nonnegative(),
    /** Completed graceful stops at the budget. */
    pausedJobsAtBudget: z.number().int().nonnegative(),
    /** Findings dismissed as "actually busy", so muted. */
    mutedAsBusy: z.number().int().nonnegative(),
  })
  .superRefine((summary, context) => {
    if (summary.approved + summary.automatic !== summary.actionsTaken) {
      context.addIssue({
        code: "custom",
        path: ["actionsTaken"],
        message: "Approved and automatic add up to the actions taken.",
      });
    }
    const weeks = summary.savedByWeek.reduce((sum, week) => sum + Math.round(week.amount * 100), 0);
    if (weeks !== Math.round(summary.saved * 100)) {
      context.addIssue({
        code: "custom",
        path: ["savedByWeek"],
        message: "The weeks add up to the money saved.",
      });
    }
  });

export type ActivityAmount = z.infer<typeof activityAmountSchema>;
export type WeeklySaving = z.infer<typeof weeklySavingSchema>;
export type ActivitySummary = z.infer<typeof activitySummarySchema>;
export type ActivityKind = z.infer<typeof activityKindSchema>;
export type Actor = z.infer<typeof actorSchema>;
export type ActivityEvent = z.infer<typeof activityEventSchema>;
