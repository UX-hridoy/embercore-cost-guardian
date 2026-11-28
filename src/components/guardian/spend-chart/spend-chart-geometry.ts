/**
 * The drawing maths for Spend Chart, kept apart from the component so it
 * can be tested with plain numbers.
 *
 * The chart is one bar per day of the budget period. All sizes are in
 * pixels. Figma (Spend Chart 28064:25899) draws a 504 × 166 plot of 30
 * days: 10px bars, one every 16.6px, starting 4px in.
 */

/** The width the chart is designed at, used until the real width is known. */
const DESIGN_WIDTH = 504;
/** The height of the plot. */
const HEIGHT = 166;
/** How far in the first bar starts, at the designed width. */
const INSET = 4;
/** The part of the designed width the day slots share: 30 slots of 16.6px. */
const SLOTS_WIDTH = 498;
/** How much of its slot a bar fills: 10 of 16.6px. */
const BAR_SHARE = 10 / 16.6;
/** How tall the largest day is drawn. It leaves 20px above for the forecast label. */
const BAR_MAX = 146;
/** How tall a day of exactly 0 is drawn, so "recorded as nothing" differs from "no reading". */
const BAR_MIN = 2;
/** The highest the pace line is ever drawn: 84.5px up, as in Figma. */
const PACE_MAX = 84.5;
/** The corner radius of a bar. */
const BAR_RADIUS = 2;
/** How far the hover column reaches past each side of its bar (board 06.2). */
const COLUMN_MARGIN = 4;
/** The room between a label's text and the pace line under it. */
const PACE_LABEL_GAP = 5.5;
/** The room between the forecast label and the tallest forecast bar. */
const FORECAST_LABEL_GAP = 9.5;
/** The height of one label line (`text-axis`). */
const LABEL_HEIGHT = 14;

/** What a day's amount is: recorded, still running, or a projection. */
type SpendDayKind = "past" | "today" | "forecast";

/** One day of the period. */
type SpendDayAmount = {
  /** "past" for a finished day, "today" for the current one, "forecast" for a projected one. */
  kind: SpendDayKind;
  /** The day's spend. `null` when there is no figure for that day. */
  amount: number | null;
};

type SpendChartInput = {
  /** The days, from the first day of the period, one per day, with no days skipped. */
  days: readonly SpendDayAmount[];
  /**
   * How many days the period has. Left out, it is the number of `days`.
   * Days beyond it are not drawn.
   */
  periodDays?: number;
  /** The budget divided by the days in the period. Left out, zero or negative: no pace line. */
  pace?: number;
  /** The width of the plot in pixels. Left out or not positive, the designed 504 is used. */
  width?: number;
  /** The measured width of the forecast label, 0 when not known yet. */
  forecastLabelWidth?: number;
};

type SpendBar = {
  /** What the bar stands for. It decides fill or dashed outline. */
  kind: SpendDayKind;
  /** The bar's left edge. */
  x: number;
  /** The bar's top edge. */
  y: number;
  /** The bar's width. */
  width: number;
  /** The bar's height. 0 for a day without a figure, which draws nothing. */
  height: number;
  /** The corner radius: 2, or less when the bar is too small for it. */
  radius: number;
  /** The stretch of the plot that selects this day when pointed at: from, to. */
  hit: readonly [number, number];
};

type SpendChartGeometry = {
  /** The width the drawing was worked out for. */
  width: number;
  /** The height of the plot: always 166. */
  height: number;
  /** One entry per day that is drawn, in order. */
  bars: SpendBar[];
  /** The left edge of every day slot of the period, for placing axis labels. */
  slots: number[];
  /** How far past each side of a bar the hover column reaches. */
  columnMargin: number;
  /** The height of the dashed pace line, or `null` when there is no pace. */
  paceY: number | null;
  /** The top of the pace label, or `null` when there is no pace. */
  paceLabelTop: number | null;
  /** Where the forecast label goes, or `null` when no forecast day is drawn. */
  forecastLabel: { left: number; top: number } | null;
};

/** Rounds to two decimals, so positions stay short and stable. */
function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Turns daily amounts into the bars, pace line and label positions of the
 * chart.
 *
 * - The period is split into equal slots across the width. A bar fills 60%
 *   of its slot, so bars grow with the chart, as on the 1024px dashboard.
 * - The scale starts at 0. Its top is the largest day, forecast included,
 *   and never less than 1.73 times the pace. So the largest day is 146px
 *   tall, and the pace line sits 84.5px up at most, where Figma draws it,
 *   and lower when a day runs far over the pace.
 * - A negative amount counts as 0. A day of 0 is a 2px mark. A day without
 *   a figure (`null`, NaN, Infinity) draws nothing and leaves its slot
 *   empty; it can still be pointed at.
 * - When every amount is 0 and there is no pace, there is nothing to scale
 *   against; every day is a 2px mark. Nothing is divided by zero.
 * - Days beyond `periodDays` are left out: a forecast never runs past the
 *   end of the period. Fewer days than the period leaves the rest empty.
 * - The forecast label stands over the first forecast day, above the
 *   tallest forecast bar or the pace line, whichever is higher, and is
 *   pulled left when it would leave the plot.
 */
function spendChartGeometry({
  days,
  periodDays,
  pace,
  width,
  forecastLabelWidth,
}: SpendChartInput): SpendChartGeometry {
  const plotWidth =
    width !== undefined && Number.isFinite(width) && width > 0 ? width : DESIGN_WIDTH;
  const slotCount =
    periodDays !== undefined && Number.isFinite(periodDays) && periodDays >= 1
      ? Math.floor(periodDays)
      : days.length;
  const drawn = days.slice(0, slotCount);

  const scale = plotWidth / DESIGN_WIDTH;
  const inset = INSET * scale;
  const slotWidth = slotCount > 0 ? (SLOTS_WIDTH * scale) / slotCount : 0;
  const barWidth = slotWidth * BAR_SHARE;
  const slotGap = slotWidth - barWidth;
  const slots = Array.from({ length: slotCount }, (_, index) => round(inset + index * slotWidth));

  const amounts = drawn.map(({ amount }) =>
    amount !== null && Number.isFinite(amount) ? Math.max(0, amount) : null,
  );
  const largest = Math.max(0, ...amounts.map((amount) => amount ?? 0));
  const dailyPace = pace !== undefined && Number.isFinite(pace) && pace > 0 ? pace : null;
  const top = Math.max(largest, dailyPace === null ? 0 : (dailyPace * BAR_MAX) / PACE_MAX);

  const bars: SpendBar[] = drawn.map(({ kind }, index) => {
    const amount = amounts[index] ?? null;
    const x = inset + index * slotWidth;
    const height =
      amount === null ? 0 : top > 0 ? Math.max(BAR_MIN, (amount / top) * BAR_MAX) : BAR_MIN;
    const from = Math.max(0, x - slotGap / 2);
    return {
      kind,
      x: round(x),
      y: round(HEIGHT - height),
      width: round(barWidth),
      height: round(height),
      radius: round(Math.min(BAR_RADIUS, barWidth / 2, height / 2)),
      hit: [round(from), round(Math.min(plotWidth, from + slotWidth))],
    };
  });

  const paceY =
    dailyPace === null || top === 0 ? null : round(HEIGHT - (dailyPace / top) * BAR_MAX);
  const paceLabelBottom = paceY === null ? null : paceY - PACE_LABEL_GAP;

  const forecastBars = bars.filter((bar) => bar.kind === "forecast" && bar.height > 0);
  const firstForecast = forecastBars[0];
  let forecastLabel: SpendChartGeometry["forecastLabel"] = null;
  if (firstForecast) {
    const tallestTop = Math.min(...forecastBars.map((bar) => bar.y));
    const bottom = Math.min(
      tallestTop - FORECAST_LABEL_GAP,
      paceLabelBottom ?? Number.POSITIVE_INFINITY,
    );
    const labelWidth =
      forecastLabelWidth !== undefined && Number.isFinite(forecastLabelWidth)
        ? Math.max(0, forecastLabelWidth)
        : 0;
    forecastLabel = {
      left: round(Math.max(0, Math.min(firstForecast.x, plotWidth - labelWidth))),
      top: round(Math.max(0, bottom - LABEL_HEIGHT)),
    };
  }

  return {
    width: plotWidth,
    height: HEIGHT,
    bars,
    slots,
    columnMargin: COLUMN_MARGIN,
    paceY,
    paceLabelTop:
      paceLabelBottom === null ? null : round(Math.max(0, paceLabelBottom - LABEL_HEIGHT)),
    forecastLabel,
  };
}

/**
 * Which day a horizontal position selects: the one whose slot holds it.
 * `null` when the position is outside every drawn day.
 */
function spendIndexAt(bars: readonly SpendBar[], x: number): number | null {
  if (!Number.isFinite(x)) return null;
  const position = bars.findIndex(({ hit: [from, to] }) => x >= from && x < to);
  return position === -1 ? null : position;
}

export { HEIGHT, spendChartGeometry, spendIndexAt };
export type { SpendBar, SpendChartGeometry, SpendChartInput, SpendDayAmount, SpendDayKind };
