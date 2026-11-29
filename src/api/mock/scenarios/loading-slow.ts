/**
 * Scenario "loading-slow" (edge case D2; screen 01.3). Monday morning with
 * a 3 second wait on every request, so the loading skeletons can be seen.
 */
import type { MockState } from "../state";
import { buildMondayMorning } from "./monday-morning";

/** How long each request waits in this scenario. */
export const SLOW_LATENCY_MS = 3000;

/** Builds the loading-slow state. */
export function buildLoadingSlow(): MockState {
  return buildMondayMorning({ scenarioId: "loading-slow", latencyMs: SLOW_LATENCY_MS });
}
