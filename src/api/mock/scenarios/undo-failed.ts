/**
 * Scenario "undo-failed" (edge case B10; screen 02.19). Monday morning; the
 * stop goes well, but the first undo cannot start the held GPUs. The
 * cluster stays stopped and unbilled, the snapshot is safe, and the action
 * ends "failed" with the message. Retrying within the undo window works.
 */
import { DEFAULT_PLAN, UNDO_STEP_SECONDS } from "../agent";
import type { MockState } from "../state";
import { buildMondayMorning } from "./monday-morning";

/** The screens' message when the restart fails (screen 02.19). */
export const UNDO_FAILURE_MESSAGE =
  "The held GPUs could not be started (CAP-503). Guardian is keeping the snapshot and the hold.";

/** Builds the undo-failed state. */
export function buildUndoFailed(): MockState {
  return buildMondayMorning({
    scenarioId: "undo-failed",
    hero: {
      plan: {
        ...DEFAULT_PLAN,
        // The first try fails at step 2, "Start the 3 instances from their disk", 16 s in.
        undo: {
          stepSeconds: UNDO_STEP_SECONDS,
          failure: { step: 1, afterSeconds: 16, message: UNDO_FAILURE_MESSAGE },
        },
      },
    },
  });
}
