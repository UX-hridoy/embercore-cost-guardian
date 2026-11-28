import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

import { sparklineGeometry } from "./sparkline-geometry";

/** What the signal did after the change. It decides the color of the later ticks. */
type SignalSparklineTrend = "dropped" | "steady";

const afterClass: Record<SignalSparklineTrend, string> = {
  /** Light indigo: the signal fell quiet, which supports "idle". */
  dropped: "stroke-data-secondary",
  /** Indigo: the signal is still active. */
  steady: "stroke-data-primary",
};

type SignalSparklineProps = Omit<
  ComponentProps<"svg">,
  "children" | "role" | "viewBox" | "values" | "max"
> & {
  /**
   * The readings, oldest first, one tick each. A negative reading counts
   * as 0. A reading that is not a finite number is treated as missing and
   * leaves a gap.
   */
  values: readonly number[];
  /**
   * "dropped" when the signal fell quiet after the change, "steady" when
   * it is still active. The caller decides, because the idle rules live
   * with the data, not in this drawing.
   */
  trend: SignalSparklineTrend;
  /**
   * What the picture shows, in words, for screen readers: "GPU use, last
   * 48 hours: 4% since the job ended". Leave it out when text right beside
   * the drawing already says the same thing (as an Evidence Row does); it
   * is then decoration and hidden from screen readers, so nothing is read
   * twice.
   */
  label?: string;
  /**
   * The reading that fills a tick completely, for example 100 for a
   * percentage. Left out, the largest reading is used.
   */
  max?: number;
  /**
   * The position in `values` of the first reading after the change (the
   * job ending). Earlier ticks are drawn dim. Left out, the readings are
   * split in half, as Figma draws them.
   */
  splitAt?: number;
};

/**
 * A tiny picture of one signal over time, drawn from its readings: dim
 * ticks before the job ended, brighter ticks after. Used in the evidence
 * table of the review panel.
 *
 * It is 72 × 16px, as in Figma, which fits 18 readings at one 2px tick
 * every 4px. Give it another size with a class; the ticks spread across
 * the width and stay 2px wide at any size.
 *
 * To assistive technology it is one image named by `label`, or nothing at
 * all when `label` is left out.
 */
function SignalSparkline({
  values,
  trend,
  label,
  max,
  splitAt,
  className,
  ...props
}: SignalSparklineProps) {
  const { width, height, before, after } = sparklineGeometry(values, { max, splitAt });

  return (
    <svg
      data-slot="signal-sparkline"
      data-trend={trend}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      fill="none"
      className={cn("h-4 w-18 shrink-0 stroke-2 *:[vector-effect:non-scaling-stroke]", className)}
      {...props}
    >
      {before ? (
        <path data-slot="signal-sparkline-before" d={before} className="stroke-data-muted" />
      ) : null}
      {after ? (
        <path data-slot="signal-sparkline-after" d={after} className={afterClass[trend]} />
      ) : null}
    </svg>
  );
}

export { SignalSparkline };
export type { SignalSparklineProps, SignalSparklineTrend };
