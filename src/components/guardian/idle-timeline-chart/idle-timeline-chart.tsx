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
  idleTimelineGeometry,
  timelineIndexAt,
  type TimelineTone,
} from "./idle-timeline-geometry";

/** The room between the hover line and the tooltip (board 06.2). */
const TOOLTIP_GAP = 12;

const toneClass: Record<TimelineTone, string> = {
  /** Dim indigo: the time the job was running. */
  work: "stroke-data-muted",
  /** Ember: time that was idle and still billed. */
  idle: "stroke-money-wasted",
  /** Indigo: the latest readings of a resource that is busy. */
  now: "stroke-data-primary",
};

/** One reading of the timeline, with its numbers and its words. */
type IdleTimelinePoint = {
  /**
   * The start of the period this reading covers, as a number of
   * milliseconds (`Date.parse` of the reading's timestamp).
   */
  time: number;
  /** GPU use in that period, 0 to 100. `null` when the reading is missing. */
  value: number | null;
  /** The period, already formatted, for the tooltip and the table: "Mon 02:00". */
  when: string;
  /** The reading in words, already formatted: "GPU use 3%", or "No reading". */
  valueText: string;
  /** One more line for the tooltip: "Billed $8.97 this hour". */
  detail?: string;
};

type IdleTimelineChartProps = Omit<ComponentProps<"div">, "children" | "role"> & {
  /**
   * The readings, in any order. One tick is drawn per reading, 4px wide.
   * The design holds 72 readings at 504px (48 hours in 40 minute steps).
   */
  points: readonly IdleTimelinePoint[];
  /** The time at the left edge, in milliseconds: the start of the 48 hours. */
  start: number;
  /** The time at the right edge, in milliseconds: now. */
  end: number;
  /**
   * When the resource went idle, in milliseconds. Readings from then on
   * are drawn as idle, and a dashed marker stands at that moment. Leave it
   * out for a resource that is busy. The agent decides this; the chart
   * never works it out from the readings.
   */
  idleSince?: number;
  /** The words beside the marker: "Job ended · Sun 08:10". Shown in capitals. */
  markerLabel?: string;
  /** The words over the idle ticks: "Idle and billed · 24 h". Shown in capitals. */
  idleLabel?: string;
  /** The text under the left end, already formatted: "Sat 08:00". Shown in capitals. */
  startLabel: string;
  /** The text under the right end, already formatted: "Now". Shown in capitals. */
  endLabel: string;
  /** What the chart is, for screen readers: "GPU use of training-cluster-2, last 48 hours". */
  label: string;
  /**
   * What the chart shows, in a sentence, for screen readers: "Busy until
   * Sunday 08:10, idle for 24 hours since". The caller writes it, because
   * this component never formats dates or percentages.
   */
  summary: string;
  /** The reading that draws a full-height tick. 100 by default. */
  max?: number;
};

/**
 * GPU use of one resource over time: a tick per reading, a dashed marker
 * where the job ended, and the idle time since then in ember. Used in the
 * Idle Watchdog card on the dashboard.
 *
 * It fills the width of its container and is 180px tall, as in Figma: a
 * 156px plot, then the two axis labels. The drawing is an SVG whose units
 * are the pixels of the measured width, so ticks, dashes and labels keep
 * their designed size at any width; only the spacing between ticks changes.
 * Until the width is known (on the server) it is drawn at the designed
 * 504px.
 *
 * Idle and busy never differ by color alone: an idle timeline has the
 * marker and its two labels, and its idle ticks are low. The outer element
 * says which it is in `data-state`: "idle" or "busy".
 *
 * Edge cases (the maths is in `idle-timeline-geometry.ts`):
 * - no readings: the empty plot, its baseline and the axis labels
 * - a missing reading leaves a gap; it can still be inspected
 * - readings above `max` stop at the top; negative ones count as 0
 * - a marker near the right edge: its label moves to the left of the line,
 *   and the idle label is left out, because to the left it would lie
 *   across the work ticks
 *
 * To assistive technology it is one image named by `label` and described
 * by `summary`, followed by a hidden table of every reading. It is one Tab
 * stop; the arrow keys, Home, End and Escape move between readings and
 * show the dark Chart Tooltip, exactly as pointing does.
 *
 * It has no loading state of its own. While the card loads, show
 * `<Skeleton shape="block" className="h-45 w-full" />` in its place.
 */
function IdleTimelineChart({
  points,
  start,
  end,
  idleSince,
  markerLabel,
  idleLabel,
  startLabel,
  endLabel,
  label,
  summary,
  max,
  ...props
}: IdleTimelineChartProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const markerLabelRef = useRef<HTMLSpanElement>(null);
  const idleLabelRef = useRef<HTMLSpanElement>(null);
  const width = useElementWidth(frameRef);
  const markerLabelWidth = useElementWidth(markerLabelRef);
  const idleLabelWidth = useElementWidth(idleLabelRef);

  const geometry = idleTimelineGeometry({
    points,
    start,
    end,
    idleSince,
    width,
    max,
    markerLabelWidth,
    idleLabelWidth,
  });

  // The words of each reading that is drawn, in the order of the ticks.
  const words: ChartPointWords[] = geometry.ticks.flatMap((tick) => {
    const point = points[tick.index];
    return point ? [{ when: point.when, value: point.valueText, detail: point.detail }] : [];
  });

  const active = useActivePoint({
    count: geometry.ticks.length,
    width: geometry.width,
    indexAt: (x) => timelineIndexAt(geometry.ticks, x),
    describe: (index) => {
      const row = words[index];
      return row ? describePoint(row) : "";
    },
  });

  const activeTick = active.index === null ? undefined : geometry.ticks[active.index];
  const labelClass = "text-label-caps absolute whitespace-nowrap";

  return (
    <ChartFrame
      data-slot="idle-timeline-chart"
      data-state={geometry.markerX === null ? "busy" : "idle"}
      label={label}
      summary={summary}
      points={words}
      active={active}
      anchor={
        activeTick
          ? { left: activeTick.center, right: activeTick.center, y: geometry.height / 2 }
          : null
      }
      tooltipGap={TOOLTIP_GAP}
      frameRef={frameRef}
      {...props}
    >
      <div aria-hidden="true" className="flex flex-col gap-2.5">
        <div data-slot="idle-timeline-plot" className="relative h-39">
          <svg
            viewBox={`0 0 ${geometry.width} ${HEIGHT}`}
            preserveAspectRatio="none"
            fill="none"
            className="block size-full *:[vector-effect:non-scaling-stroke]"
          >
            <path
              data-slot="idle-timeline-baseline"
              d={`M0 ${HEIGHT - 0.5}H${geometry.width}`}
              className="stroke-border"
            />
            {(["work", "idle", "now"] as const).map((tone) =>
              geometry.paths[tone] ? (
                <path
                  key={tone}
                  data-slot={`idle-timeline-${tone}`}
                  d={geometry.paths[tone]}
                  className={cn("stroke-4", toneClass[tone])}
                />
              ) : null,
            )}
            {geometry.markerX === null ? null : (
              <path
                data-slot="idle-timeline-marker"
                d={`M${geometry.markerX + 0.5} 0V${HEIGHT}`}
                strokeDasharray="3 3"
                className="stroke-muted-foreground"
              />
            )}
            {activeTick ? (
              <path
                data-slot="idle-timeline-hover"
                d={`M${activeTick.center} 0V${HEIGHT}`}
                className="stroke-foreground/35"
              />
            ) : null}
          </svg>
          {markerLabel && geometry.markerLabelLeft !== null ? (
            <span
              ref={markerLabelRef}
              data-slot="idle-timeline-marker-label"
              className={cn(labelClass, "text-muted-foreground top-0")}
              style={{ left: geometry.markerLabelLeft }}
            >
              {markerLabel}
            </span>
          ) : null}
          {idleLabel && geometry.markerX !== null ? (
            <span
              ref={idleLabelRef}
              data-slot="idle-timeline-idle-label"
              className={cn(
                labelClass,
                "text-money-wasted top-0 left-0",
                !geometry.idleLabel && "invisible",
              )}
              style={geometry.idleLabel ?? undefined}
            >
              {idleLabel}
            </span>
          ) : null}
        </div>
        <div
          data-slot="idle-timeline-axis"
          className="text-axis flex justify-between gap-2 whitespace-nowrap uppercase"
        >
          <span className="text-muted-foreground">{startLabel}</span>
          <span className="text-foreground">{endLabel}</span>
        </div>
      </div>
    </ChartFrame>
  );
}

export { IdleTimelineChart };
export type { IdleTimelineChartProps, IdleTimelinePoint };
