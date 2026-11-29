/**
 * Scenario "scratch-disk" (edge case B7; screen 02.12). Monday morning,
 * but 340 GB sit on training-cluster-2's temporary disk, which a snapshot
 * does not cover. The proposal lists it under what a stop loses.
 */
import type { MockState } from "../state";
import { buildMondayMorning } from "./monday-morning";

/** The scratch disk data screen 02.12 names. */
export const SCRATCH_DISK_GB = 340;

/** Builds the scratch-disk state. */
export function buildScratchDisk(): MockState {
  return buildMondayMorning({
    scenarioId: "scratch-disk",
    hero: { scratchDiskGb: SCRATCH_DISK_GB },
  });
}
