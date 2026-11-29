/**
 * Scenario "stale-data" (edge case A12; screen 01.5). Monday morning, but
 * the newest measurements arrived at 07:52, 12 minutes before the start,
 * and no more arrive, so they grow older as the clock runs. The hero's
 * proposal was made while data was fresh; approving it is refused with
 * "Data is 12 minutes old. Guardian won’t act until it is fresh."
 */
import type { MockState } from "../state";
import { buildMondayMorning } from "./monday-morning";
import { minutesAgo } from "./timeline";

/** How old the data is at the start, in minutes: over the 10-minute rule. */
export const STALE_DATA_MINUTES = 12;

/** Builds the stale-data state. */
export function buildStaleData(): MockState {
  return buildMondayMorning({
    scenarioId: "stale-data",
    dataUpdatedAt: minutesAgo(STALE_DATA_MINUTES),
  });
}
