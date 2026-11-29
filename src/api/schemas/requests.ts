import { z } from "zod";

import { actionSchema } from "./action";
import { activityKindSchema } from "./activity";
import { autonomyLevelSchema } from "./autonomy";
import { id, isoDateTime, percent } from "./common";
import { insightSchema, insightStatusSchema, insightTypeSchema } from "./insight";

/**
 * What the screens send, and two response shapes that combine contract
 * items. Request bodies are validated in `client.ts` before they leave.
 */

/** Which findings to list. Leave a field out for all. */
export const insightFilterSchema = z.object({
  status: z.array(insightStatusSchema).optional(),
  type: z.array(insightTypeSchema).optional(),
});

/** Who did it, as the Activity page's tabs group it: Guardian, people (any email) or the system. */
export const activityActorGroupSchema = z.enum(["guardian", "people", "system"]);

/**
 * Which log rows to list, newest first. `before` pages back: only rows
 * older than that row (by its id) in the same order, so "Load older" on
 * screen 05.1 continues where the last page ended, even when new rows
 * arrived on top meanwhile.
 */
export const activityFilterSchema = z.object({
  kinds: z.array(activityKindSchema).optional(),
  actor: activityActorGroupSchema.optional(),
  since: isoDateTime.optional(),
  before: id.optional(),
  limit: z.number().int().min(1).max(500).optional(),
});

/** The window of readings to fetch. */
export const readingsWindowSchema = z
  .object({
    /** How far back from now, in hours. */
    hours: z.number().int().min(1).max(744),
    /** How many readings to return. Left out: one every 40 minutes. */
    points: z.number().int().min(1).max(1000).optional(),
  })
  .refine((window) => window.points === undefined || (window.hours * 60) % window.points === 0, {
    message: "The hours must divide into whole minutes per reading.",
    path: ["points"],
  });

/** Hide a finding until a time. */
export const snoozeRequestSchema = z.object({ until: isoDateTime });

/**
 * Why a finding was dismissed. "actually-busy" mutes idle findings for that
 * resource for 7 days; "not-now" dismisses this finding only.
 */
export const dismissReasonSchema = z.enum(["actually-busy", "not-now"]);
export const dismissRequestSchema = z.object({ reason: dismissReasonSchema });

/** Change a budget. Send only the fields that change. */
export const updateBudgetRequestSchema = z
  .object({
    limit: z.number().positive().max(100_000_000).optional(),
    warnAtPercent: percent.optional(),
    proposePauseAtPercent: percent.optional(),
    hardStopEnabled: z.boolean().optional(),
  })
  .refine((change) => Object.values(change).some((value) => value !== undefined), {
    message: "Nothing to change.",
  });

/**
 * Options when approving or retrying an action. `withoutSnapshot` runs a
 * snapshot & stop without its snapshot (edge case B5, after the second
 * confirmation of screen 02.17). Left out: the normal steps.
 */
export const runActionRequestSchema = z.object({ withoutSnapshot: z.boolean().optional() });

export const setProtectedRequestSchema = z.object({ protected: z.boolean() });

export const updateAutonomyRequestSchema = z.object({ level: autonomyLevelSchema });

/** A finding together with the action it proposes (or proposed), as the review panel needs. */
export const insightDetailSchema = z.object({
  insight: insightSchema,
  action: actionSchema.nullable(),
});

export type InsightFilter = z.infer<typeof insightFilterSchema>;
export type ActivityFilter = z.infer<typeof activityFilterSchema>;
export type ActivityActorGroup = z.infer<typeof activityActorGroupSchema>;
export type ReadingsWindow = z.infer<typeof readingsWindowSchema>;
export type DismissReason = z.infer<typeof dismissReasonSchema>;
export type RunActionRequest = z.infer<typeof runActionRequestSchema>;
export type UpdateBudgetRequest = z.infer<typeof updateBudgetRequestSchema>;
export type InsightDetail = z.infer<typeof insightDetailSchema>;
