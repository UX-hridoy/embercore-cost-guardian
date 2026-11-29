/**
 * Scenario "load-error" (edge case D3; screen 01.7). Every read fails with
 * a network error, so the error state with "Try again" can be seen. No
 * numbers reach the screen, so none can be shown as if fresh.
 */
import type { MockState } from "../state";
import { buildMondayMorning } from "./monday-morning";

/** Builds the load-error state. */
export function buildLoadError(): MockState {
  return buildMondayMorning({ scenarioId: "load-error", failReads: true });
}
