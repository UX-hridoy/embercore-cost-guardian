"use client";

import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type RefObject,
} from "react";

import { ChartTooltip } from "@/components/guardian/chart-tooltip/chart-tooltip";
import {
  placeTooltip,
  type BoxSize,
  type TooltipAnchor,
} from "@/components/guardian/chart-tooltip/tooltip-placement";
import { cn } from "@/lib/utils";

import type { ActivePoint } from "./use-active-point";

/** The words for one point of a chart: its tooltip, its table row and what is read aloud. */
type ChartPointWords = {
  /** Which point this is, already formatted: "Thu 20 Nov". */
  when: string;
  /** The reading, already formatted: "$748.80". */
  value: string;
  /** One more line of context: "2.2× the daily pace". */
  detail?: string;
};

type ChartFrameProps = Omit<ComponentProps<"div">, "children" | "role"> & {
  /** What the chart is, in a few words: "GPU use, last 48 hours". */
  label: string;
  /** What the chart shows, in a sentence, for people who cannot see it. */
  summary: string;
  /** The words for every point, in reading order. They fill the tooltip and the hidden table. */
  points: readonly ChartPointWords[];
  /** Which point is being inspected and the handlers that change it, from `useActivePoint`. */
  active: ActivePoint;
  /** Where the tooltip attaches for the point being inspected. `null` shows no tooltip. */
  anchor: TooltipAnchor | null;
  /** The room between the hover mark and the tooltip, in pixels. */
  tooltipGap: number;
  /** A ref to the drawing, so the chart can measure its width. */
  frameRef: RefObject<HTMLDivElement | null>;
  /** The drawing: the plot, its labels and its axis. It is hidden from screen readers as a whole. */
  children: ReactNode;
};

/** One sentence for a point, as it is read aloud and written in the table. */
function describePoint({ when, value, detail }: ChartPointWords): string {
  return detail ? `${when}: ${value}, ${detail}` : `${when}: ${value}`;
}

/**
 * What every chart shares that is not the drawing: how it is named, read
 * and operated. Idle Timeline Chart and Spend Chart both sit in one.
 *
 * To a screen reader a chart is three things, in this order:
 * 1. One image, named by `label` and described by `summary`. The drawing
 *    inside is not read out piece by piece.
 * 2. A table of the same points, visually hidden, so every number can be
 *    reached without sight. Its caption is `label`.
 * 3. A polite live region that says one sentence when the keyboard lands on
 *    a point.
 *
 * The image is one Tab stop with the kit focus ring. With focus on it the
 * arrow keys walk the points (see `useActivePoint`). A screen reader in
 * reading mode keeps the arrow keys for itself, which is why the table
 * exists.
 *
 * It also shows the Chart Tooltip for the point being inspected and keeps
 * it inside the chart (see `placeTooltip`). The tooltip fades in over
 * 150ms, and not at all under `prefers-reduced-motion`.
 */
function ChartFrame({
  label,
  summary,
  points,
  active,
  anchor,
  tooltipGap,
  frameRef,
  className,
  children,
  ...props
}: ChartFrameProps) {
  const summaryId = useId();
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [sizes, setSizes] = useState<{ tooltip: BoxSize; box: BoxSize } | null>(null);

  const hasDetail = points.some((row) => row.detail !== undefined);
  const point = active.index === null ? undefined : points[active.index];
  const isShown = point !== undefined && anchor !== null;

  // The tooltip's size depends on its words, so it is measured each time
  // the point changes, before the browser paints.
  useLayoutEffect(() => {
    const tooltip = tooltipRef.current;
    const frame = frameRef.current;
    if (!isShown || !tooltip || !frame) return;

    const measure = () => {
      const tooltipBox = tooltip.getBoundingClientRect();
      const frameBox = frame.getBoundingClientRect();
      setSizes({
        tooltip: { width: tooltipBox.width, height: tooltipBox.height },
        box: { width: frameBox.width, height: frameBox.height },
      });
    };

    measure();
    // Its size also changes without the point changing, when the web font
    // arrives after the first measurement.
    const observer = new ResizeObserver(measure);
    observer.observe(tooltip);
    return () => observer.disconnect();
  }, [isShown, active.index, point?.when, point?.value, point?.detail, frameRef]);

  const placement =
    isShown && sizes ? placeTooltip({ anchor, gap: tooltipGap, ...sizes }) : undefined;

  return (
    <div data-slot="chart-frame" className={cn("w-full min-w-0", className)} {...props}>
      <div
        ref={frameRef}
        data-slot="chart-frame-image"
        role="img"
        aria-label={label}
        aria-describedby={summaryId}
        tabIndex={0}
        className="focus-visible:ring-ring/55 focus-visible:ring-focus relative touch-pan-y rounded-xs outline-none"
        {...active.handlers}
      >
        {children}
        {isShown ? (
          <ChartTooltip
            ref={tooltipRef}
            when={point.when}
            value={point.value}
            detail={point.detail}
            data-side={placement?.side}
            className={cn(
              "animate-fade-in absolute top-0 left-0 z-10 motion-reduce:animate-none",
              !placement && "invisible",
            )}
            style={placement ? { left: placement.left, top: placement.top } : undefined}
          />
        ) : null}
      </div>
      <p id={summaryId} hidden>
        {summary}
      </p>
      {points.length > 0 ? (
        // The wrapper is what is hidden: a table ignores a 1px size and would
        // still take its full height at the bottom of the page.
        <div className="sr-only">
          <table data-slot="chart-frame-table">
            <caption>{label}</caption>
            <tbody>
              {points.map((row, index) => (
                <tr key={index}>
                  <th scope="row">{row.when}</th>
                  <td>{row.value}</td>
                  {hasDetail ? <td>{row.detail}</td> : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <div data-slot="chart-frame-live" aria-live="polite" aria-atomic="true" className="sr-only">
        {active.announcement}
      </div>
    </div>
  );
}

export { ChartFrame, describePoint };
export type { ChartFrameProps, ChartPointWords };
