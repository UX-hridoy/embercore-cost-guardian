import { z } from "zod";

import { email, id, isoDateTime, usd } from "./common";

/** The GPU models Embercore rents (data contract, section 1). */
export const gpuTypeSchema = z.enum(["B200", "H200", "H100", "A100-80GB", "L40S", "RTX4090"]);

/** How the machine is paid for. Reserved capacity is never proposed for a stop. */
export const capacityTypeSchema = z.enum(["on-demand", "spot", "reserved"]);

/** What the machine is used for. Serving is never proposed for a stop. */
export const workloadTypeSchema = z.enum([
  "training",
  "notebook",
  "serving",
  "batch-job",
  "unknown",
]);

/** What Embercore's job system knows about the work on the machine. */
export const jobStateSchema = z.enum(["none", "queued", "running", "finished"]);

/** Where the machine is in its life. */
export const instanceStatusSchema = z.enum([
  "provisioning",
  "running",
  "stopping",
  "stopped",
  "snapshotting",
  "restarting",
  "error",
]);

/** One rented GPU machine (data contract, section 1). */
export const instanceSchema = z
  .object({
    id,
    name: z.string().min(1).max(128),
    project: z.string().min(1).max(128),
    owner: email,
    gpuType: gpuTypeSchema,
    gpuCount: z.number().int().min(1).max(8),
    capacityType: capacityTypeSchema,
    workloadType: workloadTypeSchema,
    /** The cluster the machine belongs to; null for a single machine. Idle is judged per cluster. */
    clusterId: id.nullable(),
    /** false: login, notebook and process signals are unavailable, so confidence is capped at Medium. */
    guestAgent: z.boolean(),
    /** Data on the temporary disk, erased on stop. */
    scratchDiskUsedGb: z.number().nonnegative(),
    jobState: jobStateSchema,
    checkpointPath: z.string().min(1).nullable(),
    lastCheckpointAt: isoDateTime.nullable(),
    region: z.string().min(1),
    status: instanceStatusSchema,
    /** For reserved capacity: when the reservation ends ("reserved until Mar 2027"); null otherwise. */
    reservedUntil: isoDateTime.nullable(),
    /** When a queued job is due to start ("Check again at 09:00"); null when nothing is queued. */
    nextJobAt: isoDateTime.nullable(),
    pricePerGpuHour: usd,
    startedAt: isoDateTime,
    /** true: the agent must never touch it. */
    protected: z.boolean(),
    /**
     * Who marked it protected ("protected by Sam", screen 04.1). null when it
     * is not protected, or when nobody is known (set by the platform).
     */
    protectedBy: email.nullable(),
    tags: z.array(z.string().min(1)),
  })
  .refine((instance) => instance.protected || instance.protectedBy === null, {
    path: ["protectedBy"],
    message: "Only a protected machine says who protected it.",
  });

export const instanceListSchema = z.array(instanceSchema);

export type GpuType = z.infer<typeof gpuTypeSchema>;
export type CapacityType = z.infer<typeof capacityTypeSchema>;
export type WorkloadType = z.infer<typeof workloadTypeSchema>;
export type JobState = z.infer<typeof jobStateSchema>;
export type InstanceStatus = z.infer<typeof instanceStatusSchema>;
export type Instance = z.infer<typeof instanceSchema>;
