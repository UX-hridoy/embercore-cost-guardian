/**
 * Money maths of the mock backend. Amounts that are added up are kept in
 * whole cents, so sums are exact; dollars appear only at the edge.
 */
import type { InstanceRecord, RunningInterval } from "./state";

const HOUR = 3_600_000;

/** Dollars to whole cents. */
export const toCents = (dollars: number): number => Math.round(dollars * 100);

/** Whole cents to dollars. */
export const toDollars = (cents: number): number => cents / 100;

/** Dollars rounded to the cent. */
export const roundToCent = (dollars: number): number => Math.round(dollars * 100) / 100;

/** What a machine costs per hour while it runs. */
export function hourlyCost(record: InstanceRecord): number {
  return record.instance.pricePerGpuHour * record.instance.gpuCount;
}

/** Milliseconds of `[from, to)` covered by the intervals. */
export function overlapMs(intervals: readonly RunningInterval[], from: number, to: number): number {
  let total = 0;
  for (const interval of intervals) {
    const start = Math.max(interval.from, from);
    const end = Math.min(interval.to ?? Number.POSITIVE_INFINITY, to);
    if (end > start) total += end - start;
  }
  return total;
}

/** True when the machine is running (and billed) at a moment. */
export function isRunningAt(record: InstanceRecord, time: number): boolean {
  return record.running.some(
    (interval) => interval.from <= time && (interval.to === null || time < interval.to),
  );
}

/** Dollars billed for a machine between two moments, not rounded. */
export function billedBetween(record: InstanceRecord, from: number, to: number): number {
  return (hourlyCost(record) * overlapMs(record.running, from, to)) / HOUR;
}

/** Ends the open running interval at a moment (the machine stopped). */
export function stopBilling(record: InstanceRecord, at: number): void {
  const open = record.running.find((interval) => interval.to === null);
  if (open) open.to = Math.max(open.from, at);
}

/** Opens a new running interval (the machine restarted). */
export function startBilling(record: InstanceRecord, at: number): void {
  if (!record.running.some((interval) => interval.to === null)) {
    record.running.push({ from: at, to: null });
  }
}

/**
 * Splits a total of cents over days in proportion to weights, so the parts
 * add up to exactly the total (largest remainder method). Used to shape a
 * month of daily spend like the designed chart.
 */
export function distributeCents(totalCents: number, weights: readonly number[]): number[] {
  const weightSum = weights.reduce((sum, weight) => sum + weight, 0);
  if (weights.length === 0 || weightSum <= 0) return weights.map(() => 0);
  const exact = weights.map((weight) => (totalCents * weight) / weightSum);
  const parts = exact.map(Math.floor);
  let left = totalCents - parts.reduce((sum, part) => sum + part, 0);
  const byRemainder = exact
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (const { index } of byRemainder) {
    if (left <= 0) break;
    parts[index] = (parts[index] ?? 0) + 1;
    left -= 1;
  }
  return parts;
}
