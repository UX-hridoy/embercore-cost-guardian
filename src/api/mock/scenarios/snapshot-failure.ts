/**
 * Scenario "snapshot-failure" (data contract, scenario 3; screen 02.16).
 * Monday morning, but approving the hero action fails at the snapshot step,
 * 40 seconds in. Nothing is stopped; the action ends "failed" with the
 * screen's message, and the cluster keeps running and billing. The failure
 * hits the first attempt only, so `retryAction` (attempt 2) succeeds.
 */
import { DEFAULT_PLAN } from "../agent";
import type { MockState } from "../state";
import { buildMondayMorning } from "./monday-morning";

/** The screens' message when the snapshot fails (screen 02.16). */
export const SNAPSHOT_FAILURE_MESSAGE =
  "Snapshot storage in us-east is full (SNAP-409). Free up space or raise the storage limit, then retry.";

/** Builds the snapshot-failure state. */
export function buildSnapshotFailure(): MockState {
  return buildMondayMorning({
    scenarioId: "snapshot-failure",
    hero: {
      plan: {
        ...DEFAULT_PLAN,
        failure: { step: 1, afterSeconds: 40, message: SNAPSHOT_FAILURE_MESSAGE },
      },
    },
  });
}
