"use client";

import { useRef, type ComponentProps } from "react";

import {
  ChartFrame,
  describePoint,
  type ChartPointWords,
} from "@/components/guardian/chart-frame/chart-frame";
import { useActivePoint } from "@/components/guardian/chart-frame/use-active-point";
import { useElementWidth } from "@/components/guardian/chart-frame/use-element-width";
import { cn } from "@/lib/utils";

import {
  HEIGHT,
  spendChartGeometry,
  spendIndexAt,
  type SpendDayKind,
} from "./spend-chart-geometry";

/** The room between the hover column and the tooltip (board 06.2). */
const TOOLTIP_GAP = 8;
/** The corner radius of the hover column (board 06.2). */
const COLUMN_RADIUS = 4;

/** One day of the budget period, with its number and its words. */
type SpendChartDay = {
  /**
   * "past" for a finished day, "today" for the current one, "forecast"
   * for a projected one. A forecast day is a dashed outline, never a
   * filled bar, because it is an estimate and not a record.
   */
  kind: SpendDayKind;
  /** The day's spend as a plain number: 251.68. `null` when there is no figure. */
  amount: number | null;
  /** The day, already formatted, for the tooltip and the table: "Thu 20 Nov". */
  when: string;
  /** The amount in words, already formatted: "$748.80", "Around $310", or "No reading". */
  valueText: string;
  /** One more line for the tooltip: "2.2× the daily pace". */
  detail?: string;
};

/** The budget spread evenly over the period: the dashed line across the chart. */
type SpendChartPace = {
  /** Budget ÷ days in the period, as a plain number: 333.33. */
  amount: number;
  /** The words over the line: "Budget pace · $333.33 / day". Shown in capitals. */
  label: string;
};

/** One label under the chart. */
type SpendChartAxisLabel = {
  /** Which day of the period it stands under, counted from 1. */
  day: number;
  /** The text, already formatted: "01". Shown in capitals. */
  label: string;
};

type SpendChartProps = Omit<ComponentProps<"div">, "children" | "role"> & {
  /**
   * The days, from the first day of the period, one entry per day, with no
   * days skipped. Past days, then today, then any forecast days.
   */
  days: readonly SpendChartDay[];
  /**
   * How many days the period has: 30. Left out, it is the number of
   * `days`. With fewer `days` the rest of the period stays empty; days
   * beyond it are not drawn.
   */
  periodDays?: number;
  /** The pace line. Leave it out when no budget is set: no line is drawn. */
  pace?: SpendChartPace;
  /** The word over the forecast days: "Forecast". Shown in capitals. */
  forecastLabel?: string;
  /** The labels under the chart. The label under today is drawn brighter. */
  axis: readonly SpendChartAxisLabel[];
  /** What the chart is, for screen readers: "Daily spend of llm-research, November". */
  label: string;
  /**
   * What the chart shows, in a sentence, for screen readers: spent so far,
   * the pace, and when the budget is forecast to run out ("around" a time,
   * never a promise). The caller writes it, because this component never
   * formats money or dates.
   */
  summary: string;
};

/**
 * Daily spend over the budget period: past days dim, today bright, forecast
 * days as dashed outlines, and a dashed line at the daily pace of the
 * budget. Used in the Spend Guardrails card on the dashboard.
 *
 * It fills the width of its container and is 190px tall, as in Figma: a
 * 166px plot, then the axis labels. The drawing is an SVG whose units are
 * the pixels of the measured width, so corners, dashes and labels keep
 * their designed size at any width while the bars share the room. Until
 * the width is known (on the server) it is drawn at the designed 504px.
 *
 * The three states in Figma come from the data, not from a prop:
 * - over pace and on track: `pace` and forecast days are given
 * - no budget: no `pace` and no forecast days
 *
 * Recorded and forecast never differ by color alone: a forecast day is a
 * dashed outline under the word "Forecast".
 *
 * Edge cases (the maths is in `spend-chart-geometry.ts`):
 * - no days: the empty plot and the axis labels
 * - a day without a figure leaves its slot empty; it can still be inspected
 * - a day of 0 is a 2px mark
 * - spend far over the pace pushes the pace line down; nothing is cut off
 *
 * To assistive technology it is one image named by `label` and described
 * by `summary`, followed by a hidden table of every day. It is one Tab
 * stop; the arrow keys, Home, End and Escape move between days and show
 * the dark Chart Tooltip, exactly as pointing does.
 *
 * It has no loading state of its own. While the card loads, show
 * `<Skeleton shape="block" className="h-47.5 w-full" />` in its place.
 */
function SpendChart({
  days,
  periodDays,
  pace,
  forecastLabel,
  axis,
  label,
  summary,
  ...props
}: SpendChartProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const forecastLabelRef = useRef<HTMLSpanElement>(null);
  const width = useElementWidth(frameRef);
  const forecastLabelWidth = useElementWidth(forecastLabelRef);

  const geometry = spendChartGeometry({
    days,
    periodDays,
    pace: pace?.amount,
    width,
    forecastLabelWidth,
  });

  // The words of each day that is drawn, in order.
  const words: ChartPointWords[] = days
    .slice(0, geometry.bars.length)
    .map((day) => ({ when: day.when, value: day.valueText, detail: day.detail }));

  const active = useActivePoint({
    count: geometry.bars.length,
    width: geometry.width,
    indexAt: (x) => spendIndexAt(geometry.bars, x),
    describe: (index) => {
      const row = words[index];
      return row ? describePoint(row) : "";
    },
  });

  const activeBar = active.index === null ? undefined : geometry.bars[active.index];
  const column = activeBar
    ? {
        x: activeBar.x - geometry.columnMargin,
        width: activeBar.width + geometry.columnMargin * 2,
      }
    : undefined;
  const labelClass = "text-axis text-muted-foreground absolute whitespace-nowrap uppercase";

  return (
    <ChartFrame
      data-slot="spend-chart"
      label={label}
      summary={summary}
      points={words}
      active={active}
      anchor={
        activeBar && column
          ? { left: column.x, right: column.x + column.width, y: activeBar.y }
          : null
      }
      tooltipGap={TOOLTIP_GAP}
      frameRef={frameRef}
      {...props}
    >
      <div aria-hidden="true" className="flex flex-col gap-2.5">
        <div data-slot="spend-chart-plot" className="relative h-41.5">
          <svg
            viewBox={`0 0 ${geometry.width} ${HEIGHT}`}
            preserveAspectRatio="none"
            fill="none"
            className="block size-full *:[vector-effect:non-scaling-stroke]"
          >
            {geometry.paceY === null ? null : (
              <path
                data-slot="spend-chart-pace"
                d={`M0 ${geometry.paceY}H${geometry.width}`}
                strokeDasharray="3 4"
                className="stroke-muted-foreground"
              />
            )}
            {geometry.bars.map((bar, index) =>
              bar.height === 0 ? null : bar.kind === "forecast" ? (
                // The outline is drawn inside the bar's box, as Figma's inside stroke is.
                <rect
                  key={index}
                  data-slot="spend-chart-bar"
                  data-kind={bar.kind}
                  x={bar.x + 0.5}
                  y={bar.y + 0.5}
                  width={Math.max(0, bar.width - 1)}
                  height={Math.max(0, bar.height - 1)}
                  rx={Math.max(0, bar.radius - 0.5)}
                  strokeDasharray="2 3"
                  className="stroke-data-muted"
                />
              ) : (
                <rect
                  key={index}
                  data-slot="spend-chart-bar"
                  data-kind={bar.kind}
                  x={bar.x}
                  y={bar.y}
                  width={bar.width}
                  height={bar.height}
                  rx={bar.radius}
                  className={bar.kind === "today" ? "fill-data-primary" : "fill-data-muted"}
                />
              ),
            )}
            {column ? (
              <rect
                data-slot="spend-chart-hover"
                x={column.x}
                y={0}
                width={column.width}
                height={HEIGHT}
                rx={COLUMN_RADIUS}
                className="fill-data-primary/16"
              />
            ) : null}
          </svg>
          {pace && geometry.paceLabelTop !== null ? (
            <span
              data-slot="spend-chart-pace-label"
              className={cn(labelClass, "left-0")}
              style={{ top: geometry.paceLabelTop }}
            >
              {pace.label}
            </span>
          ) : null}
          {forecastLabel && geometry.forecastLabel ? (
            <span
              ref={forecastLabelRef}
              data-slot="spend-chart-forecast-label"
              className={labelClass}
              style={geometry.forecastLabel}
            >
              {forecastLabel}
            </span>
          ) : null}
        </div>
        <div data-slot="spend-chart-axis" className="relative h-3.5">
          {axis.map(({ day, label: text }) => {
            const left = geometry.slots[day - 1];
            return left === undefined ? null : (
              <span
                key={day}
                data-slot="spend-chart-axis-label"
                className={cn(
                  labelClass,
                  "top-0",
                  days[day - 1]?.kind === "today" && "text-foreground",
                )}
                style={{ left }}
              >
                {text}
              </span>
            );
          })}
        </div>
      </div>
    </ChartFrame>
  );
}

export { SpendChart };
export type { SpendChartAxisLabel, SpendChartDay, SpendChartPace, SpendChartProps };
