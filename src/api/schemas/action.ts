import { z } from "zod";

import { email, id, isoDateTime, usd } from "./common";

/** What the agent proposes or does. */
export const actionTypeSchema = z.enum([
  "notify",
  "snapshot-and-stop",
  "graceful-stop-job",
  "hard-stop",
  "delete-storage",
]);

/**
 * Where an action stands. "approved" waits for its trigger (a budget rule,
 * step 1 running); "running" covers its steps; "undoing" is the restart
 * after an undo ("Restarting…", its `undoSteps`, about 1 min 40 s), then
 * "undone".
 */
export const actionStatusSchema = z.enum([
  "proposed",
  "approved",
  "running",
  "completed",
  "failed",
  "undoing",
  "undone",
  "cancelled",
]);

/** Where one step stands. The screens' Step Row draws each of these. */
export const stepStatusSchema = z.enum(["pending", "running", "done", "failed", "cancelled"]);

/** One step of an action (Re-check, Snapshot, Stop, Confirm) or of its undo. */
export const actionStepSchema = z.object({
  /** Plain English, from the screens: "Take a snapshot of the disk". */
  label: z.string().min(1).max(120),
  status: stepStatusSchema,
  /** How long the step usually takes, in seconds. null when the screens show no estimate. */
  estimatedSeconds: z.number().int().positive().nullable(),
  startedAt: isoDateTime.nullable(),
  finishedAt: isoDateTime.nullable(),
});

/** For a budget rule: the action waits in "approved" until spend reaches this amount. */
export const actionTriggerSchema = z.object({ atSpend: z.number().positive() });

/** Something the agent proposes or does (data contract, section 5). */
export const actionSchema = z
  .object({
    id,
    insightId: id,
    type: actionTypeSchema,
    status: actionStatusSchema,
    /** Files are kept; running programs are not restored. */
    restartable: z.boolean(),
    /** Plain-English list of what a stop loses. */
    lostOnStop: z.array(z.string().min(1)),
    /** The owner, told when the action completes. */
    notifies: email,
    /** "Stops 3 GPUs · keeps an 80 GB snapshot · saves up to $214.88/day" */
    impact: z.string().min(1).max(240),
    savingsPerDay: usd,
    snapshotStoragePerDay: usd,
    snapshotSizeGb: z.number().nonnegative(),
    steps: z.array(actionStepSchema),
    /** The restart's steps (screens 02.5, 02.6, 02.19). Empty until an undo starts. */
    undoSteps: z.array(actionStepSchema),
    /** A budget rule's spend trigger; null for an action that runs once approved. */
    trigger: actionTriggerSchema.nullable(),
    /**
     * For a budget action: the job it would pause, a cluster id or the
     * instance id of a single machine ("finetune-llama-70b · pause
     * target"). null for other actions, whose resources are on the insight.
     */
    targetResourceId: id.nullable(),
    /** 1, then one more each time a failed action is retried. */
    attempt: z.number().int().min(1),
    /**
     * True when a person chose "Stop without snapshot" (edge case B5): the
     * snapshot step is left out, nothing is stored, and the saving is the
     * full hourly price. Always false for anything Guardian does by itself.
     */
    withoutSnapshot: z.boolean(),
    /** null if automatic. */
    approvedBy: email.nullable(),
    executedAt: isoDateTime.nullable(),
    /** executedAt + 10 minutes: how long Embercore holds the same GPUs. */
    undoExpiresAt: isoDateTime.nullable(),
    /** A plain-English message on failure or cancellation. */
    error: z.string().min(1).max(240).nullable(),
  })
  .superRefine((action, context) => {
    // Only a budget action (a graceful job stop) names a pause target.
    if ((action.type === "graceful-stop-job") !== (action.targetResourceId !== null)) {
      context.addIssue({
        code: "custom",
        path: ["targetResourceId"],
        message: "targetResourceId is set exactly for a budget action (graceful-stop-job).",
      });
    }
    // Only a snapshot & stop can skip its snapshot, and only a person can choose that.
    if (action.withoutSnapshot && (action.type !== "snapshot-and-stop" || !action.approvedBy)) {
      context.addIssue({
        code: "custom",
        path: ["withoutSnapshot"],
        message: "Only a person-approved snapshot & stop can run without a snapshot.",
      });
    }
    // Only an action with a trigger can wait in "approved".
    if (action.status === "approved" && action.trigger === null) {
      context.addIssue({
        code: "custom",
        path: ["status"],
        message: "Only a budget rule with a trigger waits in approved.",
      });
    }
    // The undo window always follows the execution time by exactly 10 minutes.
    if ((action.executedAt === null) !== (action.undoExpiresAt === null)) {
      context.addIssue({
        code: "custom",
        path: ["undoExpiresAt"],
        message: "executedAt and undoExpiresAt are set together.",
      });
    }
    if (action.executedAt && action.undoExpiresAt) {
      const window = Date.parse(action.undoExpiresAt) - Date.parse(action.executedAt);
      if (window !== 10 * 60_000) {
        context.addIssue({
          code: "custom",
          path: ["undoExpiresAt"],
          message: "The undo window is 10 minutes.",
        });
      }
    }
  });

export type ActionType = z.infer<typeof actionTypeSchema>;
export type ActionStatus = z.infer<typeof actionStatusSchema>;
export type StepStatus = z.infer<typeof stepStatusSchema>;
export type ActionStep = z.infer<typeof actionStepSchema>;
export type ActionTrigger = z.infer<typeof actionTriggerSchema>;
export type Action = z.infer<typeof actionSchema>;
