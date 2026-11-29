/**
 * Scenario "busy-gpu" (data contract, scenario 4; edge case A3; screen
 * 02.10). The same project on Monday morning, but training-cluster-2's job
 * is still running, so nothing is idle. The only Guardian finding is
 * eval-runner: low GPU use while its CPU and network work hard. Confidence
 * is Low, so no action is proposed.
 */
import type { MockState } from "../state";
import { buildMondayMorning } from "./monday-morning";

/** Builds the busy-gpu state. */
export function buildBusyGpu(): MockState {
  return buildMondayMorning({ scenarioId: "busy-gpu", hero: null });
}
