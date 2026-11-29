import { z } from "zod";

import { actionTypeSchema } from "./action";

/** How much the agent may do on its own for one kind of action. */
export const autonomyLevelSchema = z.enum(["suggest-only", "ask-first", "automatic"]);

/** One autonomy setting (data contract, section 7). */
export const autonomySettingSchema = z.object({
  actionType: actionTypeSchema,
  level: autonomyLevelSchema,
  conditions: z.object({
    /** Act automatically only on high-confidence findings. */
    highConfidenceOnly: z.boolean(),
    /** Never touch protected resources. Always true; it is not a choice. */
    neverProtected: z.literal(true),
  }),
  /** How many times a person approved this kind of action. Drives the "automate it?" prompt. */
  approvalCount: z.number().int().nonnegative(),
});

export type AutonomyLevel = z.infer<typeof autonomyLevelSchema>;
export type AutonomySetting = z.infer<typeof autonomySettingSchema>;
