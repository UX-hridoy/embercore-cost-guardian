/**
 * Scenario "medium-confidence" (edge case A2; screen 02.9). Monday morning,
 * but training-cluster-2's network is still moving 4.2 MB/s, so 4 of 5
 * signals agree. Guardian still proposes the stop, naming the signal that
 * disagrees.
 */
import type { MockState } from "../state";
import { buildMondayMorning } from "./monday-morning";

/** The network reading screen 02.9 shows. */
export const BUSY_NETWORK_MBPS = 4.2;

/** Builds the medium-confidence state. */
export function buildMediumConfidence(): MockState {
  return buildMondayMorning({
    scenarioId: "medium-confidence",
    hero: {
      idle: { networkMBps: BUSY_NETWORK_MBPS },
      confidenceReason: `Network is not quiet: ${BUSY_NETWORK_MBPS} MB/s`,
    },
  });
}
