/**
 * Deterministic readings for the mock: one machine's metrics, and the
 * combined series of a cluster (data contract, sections 2 and 2a).
 *
 * Each reading averages the machine's behavior over its period, sampled
 * every 5 minutes, so the 40 minutes in which a job ended come out part
 * busy, part idle (91% and 4% give 26%). A small repeatable wobble makes
 * busy readings look real; quiet readings stay level after rounding.
 */
import type { InstanceMetric, ResourceReading } from "../schemas";
import { hourlyCost, isRunningAt } from "./billing";
import { jitter } from "./random";
import type { InstanceRecord, ProfileSegment } from "./state";

const MINUTE = 60_000;
/** The design's step: 72 readings in 48 hours. */
export const DEFAULT_STEP_MINUTES = 40;
/** How finely a period is sampled. */
const SAMPLE_MINUTES = 5;

/** The periods a window covers: their length and start times, oldest first. */
export type ReadingWindow = { stepMinutes: number; starts: number[] };

/**
 * The periods of a window that ends at the newest complete period before
 * `now` (less the data's age). Periods line up with whole steps since
 * midnight, so 40 minute readings fall on 08:00, 08:40 and so on.
 */
export function readingWindow(
  now: number,
  dataAgeMinutes: number,
  hours: number,
  points?: number,
): ReadingWindow {
  const stepMinutes = points ? (hours * 60) / points : DEFAULT_STEP_MINUTES;
  const count = points ?? Math.floor((hours * 60) / DEFAULT_STEP_MINUTES);
  const stepMs = stepMinutes * MINUTE;
  const end = Math.floor((now - dataAgeMinutes * MINUTE) / stepMs) * stepMs;
  const starts = Array.from({ length: count }, (_, index) => end - (count - index) * stepMs);
  return { stepMinutes, starts };
}

/** The behavior segment in force at a moment. */
function segmentAt(profile: readonly ProfileSegment[], time: number): ProfileSegment | undefined {
  let current = profile[0];
  for (const segment of profile) {
    if (segment.from <= time) current = segment;
    else break;
  }
  return current;
}

/** Rounds to one decimal below 10 and to whole numbers above, as the screens print it. */
const roundRate = (value: number) => (value < 10 ? Math.round(value * 10) / 10 : Math.round(value));

type PeriodAverage = {
  /** Share of the period the machine was running, 0 to 1. */
  runningShare: number;
  gpu: number;
  vramGb: number;
  cpu: number;
  networkMBps: number;
  powerWatts: number;
  segment: ProfileSegment | undefined;
};

/** Averages a machine's behavior over the running part of one period. */
function averagePeriod(record: InstanceRecord, start: number, stepMs: number): PeriodAverage {
  const samples = Math.max(1, Math.round(stepMs / (SAMPLE_MINUTES * MINUTE)));
  const totals = { gpu: 0, vramGb: 0, cpu: 0, networkMBps: 0, powerWatts: 0 };
  let running = 0;
  let last: ProfileSegment | undefined;
  for (let index = 0; index < samples; index += 1) {
    const time = start + ((index + 0.5) * stepMs) / samples;
    if (!isRunningAt(record, time)) continue;
    const segment = segmentAt(record.profile, time);
    if (!segment) continue;
    running += 1;
    last = segment;
    totals.gpu += segment.gpu;
    totals.vramGb += segment.vramGb;
    totals.cpu += segment.cpu;
    totals.networkMBps += segment.networkMBps;
    totals.powerWatts += segment.powerWatts;
  }
  const divide = (value: number) => (running ? value / running : 0);
  return {
    runningShare: running / samples,
    gpu: divide(totals.gpu),
    vramGb: divide(totals.vramGb),
    cpu: divide(totals.cpu),
    networkMBps: divide(totals.networkMBps),
    powerWatts: divide(totals.powerWatts),
    segment: last,
  };
}

/** One machine's readings over a window. */
export function instanceMetrics(record: InstanceRecord, window: ReadingWindow): InstanceMetric[] {
  const stepMs = window.stepMinutes * MINUTE;
  const id = record.instance.id;
  return window.starts.map((start) => {
    const period = averagePeriod(record, start, stepMs);
    const wobble = jitter(id, start / MINUTE);
    const present = period.runningShare > 0;
    const value = (number: number, spread: number) => number * (1 + spread * wobble);
    return {
      instanceId: id,
      timestamp: new Date(start).toISOString(),
      gpuUtilization: present ? Math.min(100, Math.round(value(period.gpu, 0.04))) : null,
      vramUsedGb: present ? Math.round(value(period.vramGb, 0.03) * 10) / 10 : null,
      vramTotalGb: record.vramTotalGb,
      cpuUtilization: present ? Math.min(100, Math.round(value(period.cpu, 0.04))) : null,
      networkMBps: present ? roundRate(value(period.networkMBps, 0.1)) : null,
      powerWatts: present ? Math.round(value(period.powerWatts, 0.02)) : null,
      gpuProcesses: record.instance.guestAgent ? (period.segment?.processes ?? []) : null,
      lastActivityAt:
        record.lastActivityAt === null ? null : new Date(record.lastActivityAt).toISOString(),
      lastActivityKind: record.lastActivity?.kind ?? null,
      lastActivityBy: record.lastActivity?.by ?? null,
    };
  });
}

/** The average of some numbers, or null when there are none. */
const mean = (values: number[]) =>
  values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;

/** Rounds a value that may be missing. */
const roundOrNull = (value: number | null, round: (value: number) => number) =>
  value === null ? null : round(value);

/**
 * The combined readings of a group of machines (a cluster, or one machine):
 * average GPU, CPU and GPU-memory use, network per machine, and the summed cost.
 */
export function combinedReadings(
  records: readonly InstanceRecord[],
  window: ReadingWindow,
): ResourceReading[] {
  const stepMs = window.stepMinutes * MINUTE;
  const perMachine = records.map((record) => instanceMetrics(record, window));
  return window.starts.map((start, index) => {
    const readings = perMachine.flatMap((series) => {
      const reading = series[index];
      return reading ? [reading] : [];
    });
    const present = <T>(pick: (reading: InstanceMetric) => T | null) =>
      readings.flatMap((reading) => {
        const value = pick(reading);
        return value === null ? [] : [value];
      });
    const cost = records.reduce(
      (sum, record) =>
        sum +
        (hourlyCost(record) * stepMs * averagePeriod(record, start, stepMs).runningShare) /
          (60 * MINUTE),
      0,
    );
    const vramShares = present((reading) =>
      reading.vramUsedGb === null ? null : (reading.vramUsedGb / reading.vramTotalGb) * 100,
    );
    return {
      timestamp: new Date(start).toISOString(),
      gpuUtilization: roundOrNull(mean(present((r) => r.gpuUtilization)), Math.round),
      cpuUtilization: roundOrNull(mean(present((r) => r.cpuUtilization)), Math.round),
      vramUsedPercent: roundOrNull(mean(vramShares), (value) => Math.round(value * 10) / 10),
      networkMBps: roundOrNull(mean(present((r) => r.networkMBps)), roundRate),
      costUsd: Math.round(cost * 100) / 100,
    };
  });
}
