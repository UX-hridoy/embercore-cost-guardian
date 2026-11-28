import type { ComponentProps } from "react";

import { Card } from "@/components/guardian/card/card";
import { Metric, type MetricProps } from "@/components/guardian/metric/metric";
import { cn } from "@/lib/utils";

/** One figure in the strip: the same four facts a `Metric` takes. */
type MetricStripItem = Pick<MetricProps, "label" | "value" | "suffix" | "tone">;

type MetricStripProps = Omit<ComponentProps<"div">, "children" | "role"> & {
  /**
   * The figures, left to right. The designs always show three. Each needs
   * a different `label`; values arrive already formatted.
   */
  metrics: readonly MetricStripItem[];
  /**
   * A name for the whole strip, for screen readers: "Finding summary".
   * With one, the strip is announced as a named group. Leave it out when a
   * heading right above already says what the figures are about.
   */
  label?: string;
};

/**
 * The sunken well that holds the figures at the top of a review panel:
 * "Wasted so far", "Max saving / day", "Confidence".
 *
 * Surface: the `surface-sunken` fill, the soft `border-subtle` outline and
 * 16px corners, with the dot texture over it. The dots glow indigo from
 * the right edge and fade out to the left, so the first figure sits on a
 * clean background (`pixel-texture` with `pixel-texture-strip`).
 *
 * Layout: the figures share the width equally, with a 1px line and 20px
 * of room on each side between them. When one figure needs more than its
 * share, it takes room from the shorter ones. When they cannot fit side by
 * side at all, the last ones move to a second row, 16px below; nothing is
 * ever cut off.
 *
 * Each figure is a `Metric`, which is read as a label and its value.
 */
function MetricStrip({ metrics, label, className, ...props }: MetricStripProps) {
  return (
    <Card
      surface="well"
      data-slot="metric-strip"
      role={label ? "group" : undefined}
      aria-label={label}
      className={cn("relative px-5 py-4", className)}
      {...props}
    >
      {/* Reaches over the 1px outline, so the dots start at the strip's corner as in Figma. */}
      <span
        data-slot="metric-strip-texture"
        aria-hidden="true"
        className="pixel-texture pixel-texture-strip pointer-events-none absolute -inset-px"
      />
      {/*
       * Every figure draws a line and 20px of room on its left; the row is
       * pulled left by the same 41px and clipped. So the line before the
       * first figure of each row is hidden, wherever a row happens to break.
       */}
      <div className="relative overflow-hidden">
        <dl data-slot="metric-strip-row" className="-ml-10.25 flex flex-wrap gap-y-4">
          {metrics.map((metric) => (
            <Metric
              key={metric.label}
              as="div"
              className="border-border-subtle ml-5 w-auto flex-1 border-l pl-5"
              {...metric}
            />
          ))}
        </dl>
      </div>
    </Card>
  );
}

export { MetricStrip };
export type { MetricStripItem, MetricStripProps };
