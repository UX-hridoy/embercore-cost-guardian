import { z } from "zod";

import { email, id, isoDateTime, percent } from "./common";

/** What the last activity on a machine was. Login and notebook need the guest agent. */
export const activityKindOnMachineSchema = z.enum(["login", "notebook", "api-call"]);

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
  /** What the last activity was ("The last API call came from…"); null when unknown. */
  lastActivityKind: activityKindOnMachineSchema.nullable(),
  /** Who it came from; null when unknown. */
  lastActivityBy: email.nullable(),
});

/** The readings of one machine over a time window, oldest first. */
export const instanceMetricsSchema = z.object({
  instanceId: id,
  /** The time between readings, in minutes. */
  stepMinutes: z.number().int().positive(),
  readings: z.array(instanceMetricSchema),
});

export type LastActivityKind = z.infer<typeof activityKindOnMachineSchema>;
export type GpuProcess = z.infer<typeof gpuProcessSchema>;
export type InstanceMetric = z.infer<typeof instanceMetricSchema>;
export type InstanceMetrics = z.infer<typeof instanceMetricsSchema>;
