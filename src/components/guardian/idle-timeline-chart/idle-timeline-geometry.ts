/**
 * The drawing maths for Idle Timeline Chart, kept apart from the component
 * so it can be tested with plain numbers.
 *
 * The timeline is a row of upright ticks, one per reading, placed by time.
 * All sizes are in pixels. Figma (Idle Timeline Chart 28064:25856) draws a
 * 504 × 156 plot of 4px ticks with 3px between them, which is 72 readings.
 */

/** The width the chart is designed at, used until the real width is known. */
const DESIGN_WIDTH = 504;
/** The height of the plot. */
const HEIGHT = 156;
/** How wide a tick is. */
const TICK_WIDTH = 4;
/** How tall the tick of a zero reading is: a square mark, so it is still visible. */
const TICK_MIN = 4;
/** How tall the tick of a reading at the top of the scale is. It leaves the top 16px free for the marker label. */
const TICK_MAX = 140;
/** How many of the latest ticks are drawn as "now" while the resource is busy. Figma draws 4. */
const NOW_TICKS = 4;
/** The room between the marker line and its labels. */
const LABEL_OFFSET = 10;
/** The height of one label line (`text-label-caps`). */
const LABEL_HEIGHT = 16;
/** The room between the idle label and the tallest idle tick. */
const IDLE_LABEL_GAP = 10;

/** One reading: when it was taken and what it was. */
type TimelineReading = {
  /** The start of the period the reading covers, as a number (milliseconds). */
  time: number;
  /** The reading, 0 up to the top of the scale. `null` when it is missing. */
  value: number | null;
};

/** How a tick is colored: work done, time idle and billed, or the latest readings of a busy resource. */
type TimelineTone = "work" | "idle" | "now";

type TimelineInput = {
  /** The readings, in any order. */
  points: readonly TimelineReading[];
  /** The time at the left edge of the plot. */
  start: number;
  /** The time at the right edge of the plot. */
  end: number;
  /** When the resource went idle. Left out, the resource counts as busy. */
  idleSince?: number;
  /** The width of the plot in pixels. Left out or not positive, the designed 504 is used. */
  width?: number;
  /** The reading that draws a full-height tick. 100 by default, for a percentage. */
  max?: number;
  /** The measured width of the marker label, 0 when not known yet. */
  markerLabelWidth?: number;
  /** The measured width of the idle label, 0 when not known yet. */
  idleLabelWidth?: number;
};

type TimelineTick = {
  /** The position of this reading in the list that was passed in. */
  index: number;
  /** The tick's left edge. */
  x: number;
  /** The tick's center line: where the hover line is drawn. */
  center: number;
  /** How tall the tick is. 0 for a missing reading, which draws nothing. */
  height: number;
  /** How the tick is colored. */
  tone: TimelineTone;
  /** The stretch of the plot that selects this reading when pointed at: from, to. */
  hit: readonly [number, number];
};

type TimelineGeometry = {
  /** The width the drawing was worked out for. */
  width: number;
  /** The height of the plot: always 156. */
  height: number;
  /** One entry per reading inside the time window, oldest first. */
  ticks: TimelineTick[];
  /** One SVG path per tone, each a set of upright lines to stroke 4px wide. Empty when there are none. */
  paths: Record<TimelineTone, string>;
  /** The left edge of the 1px marker line, or `null` while the resource is busy. */
  markerX: number | null;
  /** The left edge of the marker label, or `null` when there is no marker. */
  markerLabelLeft: number | null;
  /**
   * Where the idle label goes, or `null` when it has no place: there is no
   * marker, or the idle stretch is too narrow to hold it.
   */
  idleLabel: { left: number; top: number } | null;
};

/** Rounds to two decimals, so positions stay short and stable. */
function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Keeps a number between two bounds. When the bounds cross, the lower one wins. */
function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** A measured size that is missing or not a number counts as 0. */
function measured(value: number | undefined): number {
  return value !== undefined && Number.isFinite(value) ? Math.max(0, value) : 0;
}

/**
 * Turns readings into the ticks, marker and label positions of a timeline.
 *
 * - A reading sits at its share of the way from `start` to `end`. Unevenly
 *   spaced readings therefore stay where they belong in time. A reading
 *   before `start`, at or after `end`, or with a time that is not a number
 *   is left out.
 * - Each tick is 4px wide, 4px tall for zero and 140px for the top of the
 *   scale. A negative reading counts as 0, a reading above `max` as `max`.
 * - A missing reading (`null`, NaN, Infinity) draws nothing and leaves its
 *   place empty. It can still be pointed at.
 * - With `idleSince`, readings from that moment on are "idle" and a marker
 *   stands at it. Without, the resource is busy and its last four readings
 *   are "now".
 * - A window that is empty or runs backwards (`end` not after `start`)
 *   draws no ticks. Nothing is divided by zero.
 * - The marker label goes to the right of the marker; when it would leave
 *   the plot it goes to the left. The idle label only ever goes to the
 *   right, over the low idle ticks; to the left it would lie across the
 *   tall work ticks, so it is left out instead.
 */
function idleTimelineGeometry({
  points,
  start,
  end,
  idleSince,
  width,
  max = 100,
  markerLabelWidth,
  idleLabelWidth,
}: TimelineInput): TimelineGeometry {
  const plotWidth =
    width !== undefined && Number.isFinite(width) && width > 0 ? width : DESIGN_WIDTH;
  const span = end - start;
  const hasWindow = Number.isFinite(start) && Number.isFinite(span) && span > 0;
  const top = Number.isFinite(max) && max > 0 ? max : 0;
  const idleFrom = idleSince !== undefined && Number.isFinite(idleSince) ? idleSince : undefined;
  const lastTickX = Math.max(0, plotWidth - TICK_WIDTH);

  const inWindow = hasWindow
    ? points
        .map((point, index) => ({ ...point, index }))
        .filter(({ time }) => Number.isFinite(time) && time >= start && time < end)
        .sort((first, second) => first.time - second.time)
    : [];

  const placed: Omit<TimelineTick, "hit">[] = inWindow.map(({ index, time, value }) => {
    const x = round(clamp(((time - start) / span) * plotWidth, 0, lastTickX));
    const isMissing = value === null || !Number.isFinite(value);
    const share = isMissing || top === 0 ? 0 : clamp(value / top, 0, 1);
    const height = isMissing ? 0 : round(TICK_MIN + share * (TICK_MAX - TICK_MIN));
    const tone: TimelineTone = idleFrom !== undefined && time >= idleFrom ? "idle" : "work";
    return { index, x, center: round(x + TICK_WIDTH / 2), height, tone };
  });

  // While busy, the latest readings are highlighted as "now".
  if (idleFrom === undefined) {
    for (const tick of placed.slice(-NOW_TICKS)) tick.tone = "now";
  }

  const ticks: TimelineTick[] = placed.map((tick, position) => {
    const previous = placed[position - 1];
    const next = placed[position + 1];
    const from = previous ? round((previous.center + tick.center) / 2) : 0;
    const to = next ? round((tick.center + next.center) / 2) : plotWidth;
    return { ...tick, hit: [from, to] };
  });

  const paths: Record<TimelineTone, string> = { work: "", idle: "", now: "" };
  for (const tick of ticks) {
    if (tick.height > 0)
      paths[tick.tone] += `M${tick.center} ${HEIGHT}V${round(HEIGHT - tick.height)}`;
  }

  if (idleFrom === undefined || !hasWindow) {
    return {
      width: plotWidth,
      height: HEIGHT,
      ticks,
      paths,
      markerX: null,
      markerLabelLeft: null,
      idleLabel: null,
    };
  }

  const markerX = round(
    clamp(((idleFrom - start) / span) * plotWidth, 0, Math.max(0, plotWidth - 1)),
  );
  const toTheRight = markerX + LABEL_OFFSET;

  const markerWidth = measured(markerLabelWidth);
  const fitsRight = toTheRight + markerWidth <= plotWidth;
  const toTheLeft = markerX - LABEL_OFFSET - markerWidth;
  const markerLabelLeft = fitsRight
    ? toTheRight
    : toTheLeft >= 0
      ? toTheLeft
      : clamp(toTheRight, 0, Math.max(0, plotWidth - markerWidth));

  const tallestIdle = Math.max(
    0,
    ...ticks.filter((tick) => tick.tone === "idle").map((tick) => tick.height),
  );
  const idleLabelTop = Math.max(
    LABEL_HEIGHT + TICK_WIDTH,
    HEIGHT - tallestIdle - IDLE_LABEL_GAP - LABEL_HEIGHT,
  );
  const idleLabel =
    toTheRight + measured(idleLabelWidth) <= plotWidth
      ? { left: round(toTheRight), top: round(idleLabelTop) }
      : null;

  return {
    width: plotWidth,
    height: HEIGHT,
    ticks,
    paths,
    markerX,
    markerLabelLeft: round(markerLabelLeft),
    idleLabel,
  };
}

/**
 * Which tick a horizontal position selects: the one whose stretch holds it.
 * `null` when there are no ticks or the position is outside the plot.
 */
function timelineIndexAt(ticks: readonly TimelineTick[], x: number): number | null {
  if (!Number.isFinite(x)) return null;
  const position = ticks.findIndex(({ hit: [from, to] }, index) =>
    index === ticks.length - 1 ? x >= from && x <= to : x >= from && x < to,
  );
  return position === -1 ? null : position;
}

export { HEIGHT, idleTimelineGeometry, timelineIndexAt };
export type { TimelineGeometry, TimelineInput, TimelineReading, TimelineTick, TimelineTone };
