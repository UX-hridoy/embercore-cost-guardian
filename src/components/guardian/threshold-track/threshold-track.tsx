import type { ComponentProps } from "react";

import { TickMeter } from "@/components/guardian/tick-meter/tick-meter";
import { cn } from "@/lib/utils";

import { placeMarkers, usedPercent, type ThresholdMarker } from "./threshold-geometry";

type ThresholdTrackProps = Omit<ComponentProps<"div">, "children"> & {
  /** Money spent so far, as a plain number: 8240. */
  spent: number;
  /** The budget it is measured against, as a plain number: 10000. */
  budget: number;
  /**
   * Where Guardian warns: `{ percent: 80, label: "Warn 80%" }`. Leave it
   * out when the rule is off; no line is drawn.
   */
  warn?: ThresholdMarker;
  /** Where Guardian proposes a pause: `{ percent: 95, label: "Pause 95%" }`. */
  pause?: ThresholdMarker;
  /** The text under the left end, already formatted: "$0". */
  startLabel: string;
  /** The text under the right end, already formatted: "$10,000 · Hard stop off". */
  endLabel: string;
  /** What is measured, for screen readers: "Budget used". */
  label: string;
  /**
   * The whole picture in one sentence, for screen readers: "82% of $10,000
   * used; warns at 80%, proposes a pause at 95%". The caller writes it,
   * because this component never formats money.
   */
  valueText: string;
};

/**
 * Where spending stands against the budget: a tick meter filled to spent ÷
 * budget, with a dashed line where Guardian warns and one where it
 * proposes a pause. Used in the Budget card on the Guardrails page.
 *
 * It fills the width of its container and is 72px tall, as in Figma: the
 * marker labels on top, the meter, then the two end labels. The positions
 * are the inline styles here, because they come from data.
 *
 * Edge cases:
 * - spent over budget fills the track and stops there
 * - a line at 100% is drawn just inside the right end, so it stays visible
 * - a label near the left end stays inside the track instead of being cut
 * - two lines close together: the labels never overlap. The right label
 *   stays on its line and the left one moves left to make room, keeping
 *   8px between them. Figma does not draw this case.
 * - two lines at the same place draw as one, with both labels side by side
 *
 * To assistive technology it is one meter named by `label`, whose value is
 * read as `valueText`. Every visible label is hidden from screen readers,
 * because that sentence already holds them. Labels are shown in capitals;
 * pass them in ordinary case.
 */
function ThresholdTrack({
  spent,
  budget,
  warn,
  pause,
  startLabel,
  endLabel,
  label,
  valueText,
  className,
  ...props
}: ThresholdTrackProps) {
  const markers = placeMarkers([warn, pause]);
  const lastMarker = markers.at(-1);
  const axisClass = "text-axis text-muted-foreground absolute whitespace-nowrap uppercase";

  return (
    <div
      data-slot="threshold-track"
      className={cn("relative h-18 w-full min-w-0", className)}
      {...props}
    >
      {lastMarker ? (
        /*
         * A box from the left end to the last line. Its labels are pushed
         * to its right edge; an earlier label gets a box that ends on its
         * own line and gives way when the labels would touch.
         */
        <div
          data-slot="threshold-labels"
          aria-hidden="true"
          className={cn(axisClass, "top-0 left-0 flex min-w-max justify-end gap-2")}
          style={{ width: `${lastMarker.percent}%` }}
        >
          {markers.map((marker, index) =>
            index === markers.length - 1 ? (
              <span key={index} data-slot="threshold-label" className="ml-auto">
                {marker.label}
              </span>
            ) : (
              <span
                key={index}
                data-slot="threshold-label"
                className="min-w-max shrink text-right"
                style={{ flexBasis: `${(marker.percent / (lastMarker.percent || 1)) * 100}%` }}
              >
                {marker.label}
              </span>
            ),
          )}
        </div>
      ) : null}
      <div className="absolute inset-x-0 top-8.5">
        <TickMeter
          value={usedPercent(spent, budget)}
          label={label}
          valueText={valueText}
          className="w-full"
        />
      </div>
      {markers.map((marker, index) => (
        <span
          key={index}
          data-slot="threshold-marker"
          aria-hidden="true"
          className="bg-dashes-y text-muted-foreground absolute top-4.5 h-8.5 w-px"
          style={{ left: `min(${marker.percent}%, 100% - 1px)` }}
        />
      ))}
      <span aria-hidden="true" className={cn(axisClass, "bottom-0 left-0")}>
        {startLabel}
      </span>
      <span aria-hidden="true" className={cn(axisClass, "right-0 bottom-0")}>
        {endLabel}
      </span>
    </div>
  );
}

export { ThresholdTrack };
export type { ThresholdTrackProps };
