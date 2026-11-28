import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** What the filled ticks stand for. It decides their color. */
type TickMeterTone = "brand" | "wasted" | "warning";

const toneClass: Record<TickMeterTone, string> = {
  /** Indigo. An ordinary share: budget used, GPUs busy, time left. */
  brand: "text-data-primary",
  /** Ember. Only for a share that is wasted money. */
  wasted: "text-money-wasted",
  /** Amber. A share that has crossed a caution line. */
  warning: "text-status-warning",
};

type TickMeterProps = Omit<ComponentProps<"div">, "children" | "role"> & {
  /**
   * How full the meter is, from 0 to 100. Any number is accepted: a value
   * below 0 is shown as 0, above 100 as 100, and something that is not a
   * number as 0.
   */
  value: number;
  /** What the filled part means: "brand" (default), "wasted" or "warning". */
  tone?: TickMeterTone;
  /**
   * What is being measured, for screen readers, for example "Budget used".
   * Leave it out only when text right beside the meter already states the
   * same value (as the share in a Resource Row does); the meter is then
   * decoration and hidden from screen readers, so nothing is read twice.
   */
  label?: string;
  /**
   * The value in words, for screen readers, for example "82% of budget
   * used". Left out, the rounded percentage is read: "82%".
   */
  valueText?: string;
};

/** Keeps a value inside 0 to 100. Anything that is not a number counts as 0. */
function clampPercent(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

/**
 * A row of ticks filled from the left to a percentage. Used inside Stat
 * Card, the spend list, the toast countdown and Threshold Track.
 *
 * It is 120px wide and 18px tall, as in Figma. Give it another size with a
 * class (`w-full`, `h-3.5`); the ticks keep their 3px width and 2px spacing
 * at any size, and the fill stays a percentage of the width.
 *
 * Both rows of ticks are drawn on one grid: the empty meter underneath, the
 * filled part on top of it, cut off at `value` percent of the width. The
 * width is the one inline style here, because it comes from data.
 *
 * To assistive technology it is a meter named by `label`, with the value
 * read as `valueText`. The ticks themselves are decoration. Without a
 * `label` the whole meter is decoration.
 */
function TickMeter({
  value,
  tone = "brand",
  label,
  valueText,
  className,
  ...props
}: TickMeterProps) {
  const percent = clampPercent(value);

  return (
    <div
      data-slot="tick-meter"
      data-tone={tone}
      {...(label
        ? {
            role: "meter",
            "aria-label": label,
            "aria-valuemin": 0,
            "aria-valuemax": 100,
            "aria-valuenow": percent,
            "aria-valuetext": valueText ?? `${Math.round(percent)}%`,
          }
        : { "aria-hidden": true })}
      className={cn("bg-ticks text-data-track relative h-4.5 w-30 shrink-0", className)}
      {...props}
    >
      <div
        data-slot="tick-meter-fill"
        aria-hidden="true"
        className={cn("bg-ticks absolute inset-y-0 left-0", toneClass[tone])}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

export { TickMeter };
export type { TickMeterProps, TickMeterTone };
