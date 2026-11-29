import { z } from "zod";

import { id, isoDateTime, percent, usd } from "./common";

/**
 * One combined reading of a resource (data contract, section 2a).
 * Utilizations are averages over the resource's machines; `null` marks a
 * missing reading, which the charts draw as a gap.
 */
export const resourceReadingSchema = z.object({
  /** The start of the period this reading covers. */
  timestamp: isoDateTime,
  gpuUtilization: percent.nullable(),
  cpuUtilization: percent.nullable(),
  /** GPU memory in use as a share of the GPU memory there is, averaged over the machines. */
  vramUsedPercent: percent.nullable(),
  /**
   * Average per machine, in megabytes per second, because the idle rule
   * (under 1 MB/s) applies per machine. `null` with a missing reading.
   */
  networkMBps: z.number().nonnegative().nullable(),
  /** What the period was billed: price per GPU hour × GPUs × the running part of the period. */
  costUsd: usd,
});

/**
 * The readings of a cluster, or of a single machine, over a time window,
 * oldest first. 48 hours at a 40 minute step is 72 readings.
 */
export const resourceReadingsSchema = z.object({
  /** A cluster id (`clu_02`), or an instance id for a single machine. */
  resourceId: id,
  stepMinutes: z.number().int().positive(),
  readings: z.array(resourceReadingSchema),
});

export type ResourceReading = z.infer<typeof resourceReadingSchema>;
export type ResourceReadings = z.infer<typeof resourceReadingsSchema>;
