/**
 * Scenario "stop-failed" (edge case B8; screen 02.18). Monday morning, but
 * after a good snapshot the stop request times out after 2 minutes. The
 * cluster is still running and still billed; the snapshot is kept. The
 * failure hits the first attempt only: `retryAction` skips the snapshot,
 * which exists, and the stop succeeds.
 */
import { DEFAULT_PLAN } from "../agent";
import type { MockState } from "../state";
import { buildMondayMorning } from "./monday-morning";

/** The screens' message when the stop fails (screen 02.18). */
export const STOP_FAILURE_MESSAGE =
  "The stop request timed out after 2 minutes (STOP-504). Your snapshot is safe.";

/** Builds the stop-failed state. */
export function buildStopFailed(): MockState {
  return buildMondayMorning({
    scenarioId: "stop-failed",
    hero: {
      plan: {
        ...DEFAULT_PLAN,
        failure: { step: 2, afterSeconds: 120, message: STOP_FAILURE_MESSAGE },
      },
    },
  });
}
