/**
 * Where a Chart Tooltip goes, kept apart from the components so it can be
 * tested with plain numbers. All sizes are in pixels, measured from the top
 * left corner of the chart.
 */

/** The mark the tooltip belongs to: a hover line or a highlighted column. */
type TooltipAnchor = {
  /** The left edge of the mark. For a line, the same as `right`. */
  left: number;
  /** The right edge of the mark. */
  right: number;
  /** The height the tooltip centers on: the top of a bar, or the middle of a line. */
  y: number;
};

/** A width and a height. */
type BoxSize = {
  width: number;
  height: number;
};

type TooltipPlacementInput = {
  /** The mark the tooltip belongs to. */
  anchor: TooltipAnchor;
  /** The room between the mark and the tooltip. */
  gap: number;
  /** The measured size of the tooltip. */
  tooltip: BoxSize;
  /** The size of the chart the tooltip must stay inside. */
  box: BoxSize;
};

type TooltipPlacement = {
  /** The tooltip's left edge. */
  left: number;
  /** The tooltip's top edge. */
  top: number;
  /** Which side of the mark it ended up on. "over" means the chart is too narrow for either side. */
  side: "right" | "left" | "over";
};

/** Keeps a number between two bounds. When the bounds cross, the lower one wins. */
function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** A measurement that is missing or not a number counts as 0. */
function size(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

/**
 * Puts the tooltip beside its mark and inside the chart.
 *
 * - It goes to the right of the mark, as board 06.2 draws the Spend Chart.
 * - When it does not fit there it goes to the left, as board 06.2 draws the
 *   Idle Timeline.
 * - When the chart is too narrow for either side it lies over the mark,
 *   pushed as far as needed to stay inside.
 * - Up and down, it centers on the anchor and then stays inside the chart.
 */
function placeTooltip({ anchor, gap, tooltip, box }: TooltipPlacementInput): TooltipPlacement {
  const tooltipWidth = size(tooltip.width);
  const tooltipHeight = size(tooltip.height);
  const boxWidth = size(box.width);
  const boxHeight = size(box.height);
  const room = size(gap);
  const anchorLeft = size(anchor.left);
  const anchorRight = Math.max(anchorLeft, size(anchor.right));

  const top = clamp(size(anchor.y) - tooltipHeight / 2, 0, Math.max(0, boxHeight - tooltipHeight));

  const onTheRight = anchorRight + room;
  if (onTheRight + tooltipWidth <= boxWidth) {
    return { left: onTheRight, top, side: "right" };
  }

  const onTheLeft = anchorLeft - room - tooltipWidth;
  if (onTheLeft >= 0) {
    return { left: onTheLeft, top, side: "left" };
  }

  return { left: clamp(onTheRight, 0, Math.max(0, boxWidth - tooltipWidth)), top, side: "over" };
}

export { placeTooltip };
export type { BoxSize, TooltipAnchor, TooltipPlacement, TooltipPlacementInput };
