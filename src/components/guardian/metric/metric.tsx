import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** What kind of figure this is. It decides the figure's color. */
type MetricTone = "neutral" | "wasted" | "danger";

const toneClass: Record<MetricTone, string> = {
  /** The everyday figure, in the main text color. */
  neutral: "text-foreground",
  /** Ember. Only when the figure is wasted money. */
  wasted: "text-money-wasted",
  /** Red. Only for a failure or an overrun, such as "Over by". */
  danger: "text-status-danger",
};

type MetricProps = Omit<ComponentProps<"dl">, "children"> & {
  /** The small caps line above the figure, for example "Wasted so far". */
  label: string;
  /**
   * The figure, already formatted for display: "$214.20", "82%", "High".
   * This component never formats numbers or money itself.
   */
  value: string;
  /**
   * A short note after the figure, on the same baseline, for example
   * "· 5 of 5 signals" or "of 12".
   */
  suffix?: string;
  /**
   * "neutral" (default), "wasted" or "danger". Color is never the only
   * signal: the label must say the same thing in words ("Wasted so far",
   * "Over by").
   */
  tone?: MetricTone;
};

/**
 * A small caps label over one figure: the three numbers in a zone card, in
 * the review panel and on the Guardrails and Activity pages.
 *
 * It is as wide as its longer line and never wraps, as in Figma. It is a
 * one-entry description list, so a screen reader reads the label first and
 * then the value, as one item.
 */
function Metric({ label, value, suffix, tone = "neutral", className, ...props }: MetricProps) {
  return (
    <dl
      data-slot="metric"
      data-tone={tone}
      className={cn("flex w-fit flex-col gap-1.5 whitespace-nowrap", className)}
      {...props}
    >
      <dt className="text-label-caps text-muted-foreground">{label}</dt>
      <dd className="flex items-baseline gap-1">
        <span data-slot="metric-value" className={cn("text-figure-lg", toneClass[tone])}>
          {value}
        </span>
        {suffix ? (
          <span data-slot="metric-suffix" className="text-caption text-muted-foreground">
            {suffix}
          </span>
        ) : null}
      </dd>
    </dl>
  );
}

export { Metric };
export type { MetricProps, MetricTone };
