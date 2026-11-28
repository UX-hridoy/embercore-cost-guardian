/**
 * The drawing maths for Signal Sparkline, kept apart from the component so
 * it can be tested with plain numbers.
 *
 * The sparkline is a row of upright ticks, one per reading. Sizes are in
 * the drawing's own units; at the designed size (18 readings in 72 × 16px)
 * one unit is one pixel. Figma: a dashed line, dash 2, gap 2 (Signal
 * Sparkline 28064:25844).
 */

/** From the left edge of one tick to the left edge of the next: a 2 unit tick and a 2 unit gap. */
const TICK_PITCH = 4;
/** From a tick's left edge to its center line. */
const TICK_CENTER = 1;
/** The height of the drawing. */
const HEIGHT = 16;
/** How tall the tick of a zero reading is, so it is still visible. */
const TICK_MIN = 2;
/** How tall the tick of a reading at the top of the scale is. */
const TICK_MAX = 14;

type SparklineOptions = {
  /**
   * The reading that fills a tick completely, for example 100 for a
   * percentage. Left out, or not above 0, the largest reading is used.
   */
  max?: number;
  /**
   * The position of the first reading after the change. Left out, the
   * readings are split in half.
   */
  splitAt?: number;
};

type SparklineGeometry = {
  /** The width of the drawing: 4 units per reading. */
  width: number;
  /** The height of the drawing: always 16 units. */
  height: number;
  /** The SVG path of the ticks before the change. Empty when there are none. */
  before: string;
  /** The SVG path of the ticks from the change onwards. Empty when there are none. */
  after: string;
};

/** Rounds to two decimals, so the path stays short and stable. */
function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Turns a list of readings into the two SVG paths of a sparkline.
 *
 * - Each reading becomes one upright line, 2 units up from the bottom for
 *   zero and 14 units for the top of the scale.
 * - A negative reading counts as 0. A reading above `max` counts as `max`.
 * - A reading that is not a finite number (NaN, Infinity) is a missing
 *   reading: it draws nothing and leaves its place empty, so the readings
 *   after it stay where they belong in time.
 * - When every reading is the same the ticks are level: full height, or
 *   the minimum height when they are all 0. Nothing is divided by zero.
 */
function sparklineGeometry(
  values: readonly number[],
  { max, splitAt }: SparklineOptions = {},
): SparklineGeometry {
  const readings = values.map((value) => (Number.isFinite(value) ? Math.max(0, value) : null));
  const largest = Math.max(0, ...readings.map((reading) => reading ?? 0));
  const top = max !== undefined && Number.isFinite(max) && max > 0 ? max : largest;

  const requestedSplit =
    splitAt !== undefined && Number.isFinite(splitAt)
      ? Math.round(splitAt)
      : Math.floor(readings.length / 2);
  const split = Math.min(readings.length, Math.max(0, requestedSplit));

  const ticks = readings.map((reading, index) => {
    if (reading === null) return "";
    const share = top > 0 ? Math.min(1, reading / top) : 0;
    const tickHeight = TICK_MIN + share * (TICK_MAX - TICK_MIN);
    return `M${index * TICK_PITCH + TICK_CENTER} ${HEIGHT}V${round(HEIGHT - tickHeight)}`;
  });

  return {
    width: Math.max(1, readings.length) * TICK_PITCH,
    height: HEIGHT,
    before: ticks.slice(0, split).join(""),
    after: ticks.slice(split).join(""),
  };
}

export { sparklineGeometry };
export type { SparklineGeometry, SparklineOptions };
