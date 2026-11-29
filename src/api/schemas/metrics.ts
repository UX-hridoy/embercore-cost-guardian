import { z } from "zod";

import { id, isoDateTime, percent } from "./common";

/** A program holding GPU memory. Supporting evidence only. */
export const gpuProcessSchema = z.object({
  name: z.string().min(1).max(128),
  vramGb: z.number().nonnegative(),
});

/**
 * One reading of one machine (data contract, section 2). A figure is `null`
 * when the machine sent no reading for that period, for example while it
 * was stopped.
 */
export const instanceMetricSchema = z.object({
  instanceId: id,
  /** The start of the period this reading covers. */
  timestamp: isoDateTime,
  gpuUtilization: percent.nullable(),
  vramUsedGb: z.number().nonnegative().nullable(),
  vramTotalGb: z.number().positive(),
  cpuUtilization: percent.nullable(),
  /** Megabytes per second, as the screens show it ("4.2 MB/s"). */
  networkMBps: z.number().nonnegative().nullable(),
  powerWatts: z.number().nonnegative().nullable(),
  /** null without the guest agent. */
  gpuProcesses: z.array(gpuProcessSchema).nullable(),
  /** Last login, notebook run or API call. */
  lastActivityAt: isoDateTime.nullable(),
});

/** The readings of one machine over a time window, oldest first. */
export const instanceMetricsSchema = z.object({
  instanceId: id,
  /** The time between readings, in minutes. */
  stepMinutes: z.number().int().positive(),
  readings: z.array(instanceMetricSchema),
});

export type GpuProcess = z.infer<typeof gpuProcessSchema>;
export type InstanceMetric = z.infer<typeof instanceMetricSchema>;
export type InstanceMetrics = z.infer<typeof instanceMetricsSchema>;
