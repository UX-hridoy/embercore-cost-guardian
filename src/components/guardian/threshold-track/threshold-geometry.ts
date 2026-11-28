/** A line across the budget: where Guardian warns, or where it proposes a pause. */
type ThresholdMarker = {
  /** Where the line sits, as a percentage of the budget, 0 to 100. */
  percent: number;
  /** The words over the line: "Warn 80%". */
  label: string;
};

/** Keeps a percentage inside 0 to 100. */
function clampPercent(value: number): number {
  return Math.min(100, Math.max(0, value));
}

/**
 * How much of the budget is used, as a percentage from 0 to 100.
 *
 * Spending over the budget shows as a full track (100), spending below
 * zero as an empty one. A budget that is zero, negative or not a number
 * has nothing to measure against, so it also gives an empty track instead
 * of a division by zero.
 */
function usedPercent(spent: number, budget: number): number {
  if (!Number.isFinite(spent) || !Number.isFinite(budget) || budget <= 0) return 0;
  return clampPercent((spent / budget) * 100);
}

/**
 * The markers that can be drawn, from left to right.
 *
 * A marker that is missing (the rule is switched off) or whose position is
 * not a number is left out. Positions are kept inside 0 to 100. Markers
 * are put in order of position, so a warn line set above the pause line
 * still gives labels that read left to right; two at the same position
 * keep the order they were given in.
 */
function placeMarkers(markers: readonly (ThresholdMarker | undefined)[]): ThresholdMarker[] {
  return markers
    .filter((marker): marker is ThresholdMarker => marker !== undefined)
    .filter((marker) => Number.isFinite(marker.percent))
    .map((marker) => ({ ...marker, percent: clampPercent(marker.percent) }))
    .sort((first, second) => first.percent - second.percent);
}

export { placeMarkers, usedPercent };
export type { ThresholdMarker };
