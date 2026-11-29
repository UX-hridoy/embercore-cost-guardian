import { z } from "zod";

import { email, id, isoDateTime, usd } from "./common";

/** What kind of thing the agent noticed. */
export const insightTypeSchema = z.enum([
  "idle",
  "unused-commitment",
  "budget-forecast",
  "idle-storage",
]);

/** Where a finding stands. "watching" holds blocked and low-confidence findings. */
export const insightStatusSchema = z.enum([
  "open",
  "watching",
  "snoozed",
  "muted",
  "dismissed",
  "resolved",
]);

/** The statuses of a finding that is closed and listed under Done. */
export const CLOSED_STATUSES: readonly z.infer<typeof insightStatusSchema>[] = [
  "resolved",
  "dismissed",
  "muted",
];

/** A counted level, never a percentage (agent-behavior.md, section 4). */
export const confidenceSchema = z.enum(["high", "medium", "low"]);

/** Why the agent will not propose a stop, whatever the signals say. */
export const blockerSchema = z.enum([
  "protected",
  "serving",
  "job-queued",
  "recent-activity",
  "partial-cluster",
  "just-started",
  "stale-data",
]);

/** The five idle signals, always in this order (agent-behavior.md, section 4). */
export const signalSchema = z.enum(["gpu-utilization", "vram", "cpu", "network", "last-activity"]);

/**
 * One signal behind a finding, checked against its idle rule.
 *
 * - `value`: the reading now: % for GPU and CPU, GB for VRAM, MB/s for
 *   network. `null` for last activity (see `at`) and when unavailable.
 * - `threshold`: the rule's number: 10 (%), 5 (%), 1 (MB/s), 2 (hours).
 *   `null` for VRAM, whose rule is "not changing".
 * - `at`: for last activity, when it happened. `null` otherwise.
 * - `passes`: meets the idle rule; `null` when it could not be checked
 *   (the guest agent is missing).
 */
export const evidenceSchema = z.object({
  signal: signalSchema,
  value: z.number().nonnegative().nullable(),
  threshold: z.number().nonnegative().nullable(),
  at: isoDateTime.nullable(),
  /** The time range the signal was judged over. */
  from: isoDateTime,
  to: isoDateTime,
  passes: z.boolean().nullable(),
});

/** Where a teammate stopped a resource outside Guardian (edge case B2). */
export const stoppedViaSchema = z.enum(["instances-page", "api", "console"]);

/**
 * Someone stopped the resource outside Guardian before its action ran
 * (B2, screen 02.15): "Stopped from the Instances page at 08:07, with a
 * snapshot."
 */
export const stoppedOutsideSchema = z.object({
  by: email,
  at: isoDateTime,
  via: stoppedViaSchema,
  /** Whether they kept a snapshot when they stopped it. */
  withSnapshot: z.boolean(),
});

/** Something the agent noticed (data contract, section 4). */
export const insightSchema = z
  .object({
    id,
    type: insightTypeSchema,
    status: insightStatusSchema,
    resourceIds: z.array(id).min(1),
    /** Plain English: "3 H100s look idle". */
    headline: z.string().min(1).max(160),
    /**
     * A counted level. `null` for a `budget-forecast` finding: a forecast is
     * arithmetic, not counted signals ("Forecast" in the table).
     */
    confidence: confidenceSchema.nullable(),
    /** Why that level, or for a forecast what it is based on ("Based on 4 clusters at $31.20/hour"). */
    confidenceReason: z.string().min(1).max(240),
    blockedBy: blockerSchema.nullable(),
    /** true when the guest agent is missing. */
    limitedSignals: z.boolean(),
    mutedUntil: isoDateTime.nullable(),
    resolvedReason: z.string().min(1).max(64).nullable(),
    evidence: z.array(evidenceSchema),
    costSoFar: usd,
    /** Net of snapshot storage. Always shown as "up to … if it stays idle". 0 for reserved capacity. */
    savingsPerDay: usd,
    /** When the resource actually went idle. null for findings that are not about idleness. */
    idleSince: isoDateTime.nullable(),
    /** null when the agent only mentions it. */
    proposedActionId: id.nullable(),
    /** When the agent became sure. */
    detectedAt: isoDateTime,
    snoozedUntil: isoDateTime.nullable(),
    dismissReason: z.string().min(1).max(64).nullable(),
    /**
     * For a budget finding resolved by raising the budget: the limit before
     * (8000), shown as "$8,000 limit". null otherwise.
     */
    limitBefore: z.number().positive().nullable(),
    /**
     * When the finding left "open" or "watching": resolved, dismissed or
     * muted. null while it is still open, watched or snoozed. The Done tab
     * sorts by it, newest first (decision 72).
     */
    closedAt: isoDateTime.nullable(),
    /**
     * Set when someone stopped the resource outside Guardian before its
     * action ran (B2). null otherwise.
     */
    stoppedOutside: stoppedOutsideSchema.nullable(),
  })
  .superRefine((insight, context) => {
    // A closed finding knows when it closed; any other finding does not.
    if (CLOSED_STATUSES.includes(insight.status) !== (insight.closedAt !== null)) {
      context.addIssue({
        code: "custom",
        path: ["closedAt"],
        message: "closedAt is set exactly for a resolved, dismissed or muted finding.",
      });
    }
    // Only a finding closed because someone else stopped it says how they did.
    if (insight.stoppedOutside !== null && insight.resolvedReason !== "stopped-by-other") {
      context.addIssue({
        code: "custom",
        path: ["stoppedOutside"],
        message: "stoppedOutside is set only on a finding resolved as stopped-by-other.",
      });
    }
    // A forecast has no confidence level; every other finding has one.
    if ((insight.type === "budget-forecast") !== (insight.confidence === null)) {
      context.addIssue({
        code: "custom",
        path: ["confidence"],
        message: "Confidence is null for a budget forecast, and set for every other finding.",
      });
    }
    // Agent rule: a blocked or low-confidence finding never carries a proposal.
    if ((insight.blockedBy !== null || insight.confidence === "low") && insight.proposedActionId) {
      context.addIssue({
        code: "custom",
        path: ["proposedActionId"],
        message: "A blocked or low-confidence finding must not propose an action.",
      });
    }
    // Only a budget finding closed by raising the budget remembers the limit before.
    if (
      insight.limitBefore !== null &&
      !(insight.type === "budget-forecast" && insight.resolvedReason === "budget-raised")
    ) {
      context.addIssue({
        code: "custom",
        path: ["limitBefore"],
        message: "limitBefore is set only on a budget finding resolved by raising the budget.",
      });
    }
    // Agent rule: confidence is capped at Medium without the guest agent.
    if (insight.limitedSignals && insight.confidence === "high") {
      context.addIssue({
        code: "custom",
        path: ["confidence"],
        message: "Confidence cannot be High with limited signals.",
      });
    }
  });

export const insightListSchema = z.array(insightSchema);

export type InsightType = z.infer<typeof insightTypeSchema>;
export type InsightStatus = z.infer<typeof insightStatusSchema>;
export type Confidence = z.infer<typeof confidenceSchema>;
export type Blocker = z.infer<typeof blockerSchema>;
export type Signal = z.infer<typeof signalSchema>;
export type Evidence = z.infer<typeof evidenceSchema>;
export type Insight = z.infer<typeof insightSchema>;
export type StoppedVia = z.infer<typeof stoppedViaSchema>;
export type StoppedOutside = z.infer<typeof stoppedOutsideSchema>;
