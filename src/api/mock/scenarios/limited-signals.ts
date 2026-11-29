/**
 * Scenario "limited-signals" (edge case A11; screen 02.11). Monday
 * morning, but training-cluster-2 runs a custom image without Embercore's
 * helper (the guest agent). Logins can't be read, so last activity is
 * unavailable and confidence is capped at Medium. The stop is still proposed.
 */
import type { MockState } from "../state";
import { buildMondayMorning } from "./monday-morning";

/** Builds the limited-signals state. */
export function buildLimitedSignals(): MockState {
  return buildMondayMorning({
    scenarioId: "limited-signals",
    hero: {
      facts: { guestAgent: false },
      confidenceReason: "4 of 4 readable signals agree. Login activity is unavailable",
    },
  });
}
