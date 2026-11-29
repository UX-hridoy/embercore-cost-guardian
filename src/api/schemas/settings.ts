import { z } from "zod";

import { autonomySettingSchema } from "./autonomy";
import { email, id, isoDateTime } from "./common";

/**
 * Guardian settings (data contract, section 8): what the Guardrails page
 * (screen 04.1) reads and saves, apart from the budget.
 *
 * The three idle-rule selects offer the values decided in contract section
 * 8a; the defaults are the drawn values (2 hours, 7 days, 10 minutes).
 */

/** "Idle for at least": hours of agreeing signals before a finding is sure. */
export const IDLE_FOR_HOURS_OPTIONS = [1, 2, 4, 8] as const;
/** "After “actually busy”": days a dismissed resource stays muted. */
export const MUTE_DAYS_OPTIONS = [1, 3, 7, 14, 30] as const;
/**
 * "Ignore data older than": minutes after which data is stale. Never more
 * than 10, the agent's own rule (decision 77): the setting can only make
 * Guardian stricter.
 */
export const STALE_AFTER_MINUTES_OPTIONS = [2, 5, 10] as const;

/** One of a list of numbers. */
const oneOf = <T extends readonly [number, ...number[]]>(options: T) =>
  z.union(options.map((option) => z.literal(option)) as unknown as [z.ZodLiteral<T[number]>]);

/** "When something counts as idle" on 04.1. */
export const idleRuleSchema = z.object({
  idleForHours: oneOf(IDLE_FOR_HOURS_OPTIONS),
  muteDays: oneOf(MUTE_DAYS_OPTIONS),
  staleAfterMinutes: oneOf(STALE_AFTER_MINUTES_OPTIONS),
});

export const guardianSettingsSchema = z
  .object({
    /** true when a person paused Guardian: no new findings or proposals; nothing else changes. */
    paused: z.boolean(),
    /** Who paused it and when ("Paused by Sam at 07:14"). Both null while running. */
    pausedBy: email.nullable(),
    pausedAt: isoDateTime.nullable(),
    idleRule: idleRuleSchema,
    /** One row per action type on 04.1, in its order. */
    autonomy: z.array(autonomySettingSchema),
    /** Resources Guardian never touches: cluster ids, or instance ids for single machines. */
    protectedResourceIds: z.array(id),
  })
  .superRefine((settings, context) => {
    const named = settings.pausedBy !== null && settings.pausedAt !== null;
    const empty = settings.pausedBy === null && settings.pausedAt === null;
    if (settings.paused ? !named : !empty) {
      context.addIssue({
        code: "custom",
        path: ["pausedBy"],
        message: "pausedBy and pausedAt are set exactly when Guardian is paused.",
      });
    }
  });

/** Change Guardian settings. Send only what changes. */
export const updateGuardianSettingsRequestSchema = z
  .object({
    paused: z.boolean().optional(),
    idleRule: idleRuleSchema.partial().optional(),
  })
  .refine((change) => change.paused !== undefined || change.idleRule !== undefined, {
    message: "Nothing to change.",
  });

/** The four tones of the header's Agent Status (contract section 8a). */
export const guardianStateSchema = z.enum(["live", "stale", "paused", "offline"]);

/** What the header's Agent Status shows (contract section 8a). */
export const guardianStatusSchema = z.object({
  state: guardianStateSchema,
  /** When the newest measurements arrived. Older than `staleAfterMinutes` is "stale". */
  dataUpdatedAt: isoDateTime,
  /** When the agent last evaluated everything. */
  lastCheckAt: isoDateTime,
  /** When Guardian was switched on for this project ("Switched on 30 min ago"). */
  switchedOnAt: isoDateTime,
  /** Who switched it on ("Switched on by sam@acme.ai at 07:34"); null when the platform did. */
  switchedOnBy: email.nullable(),
  /**
   * When Guardian first has enough measurements to call anything idle:
   * `switchedOnAt` plus the idle rule's `idleForHours`. Until then there
   * are no idle findings, and the dashboard shows its first-use state (01.2).
   */
  firstCheckAt: isoDateTime,
});

export type IdleRule = z.infer<typeof idleRuleSchema>;
export type GuardianState = z.infer<typeof guardianStateSchema>;
export type GuardianStatus = z.infer<typeof guardianStatusSchema>;
export type GuardianSettings = z.infer<typeof guardianSettingsSchema>;
export type UpdateGuardianSettingsRequest = z.infer<typeof updateGuardianSettingsRequestSchema>;
