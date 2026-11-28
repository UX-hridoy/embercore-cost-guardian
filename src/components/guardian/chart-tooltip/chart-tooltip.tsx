import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

type ChartTooltipProps = Omit<ComponentProps<"div">, "children"> & {
  /** Which point this is, already formatted: "Thu 20 Nov", "Mon 02:00". Shown in capitals. */
  when: string;
  /** The reading at that point, already formatted: "$748.80", "GPU use 3%". */
  value: string;
  /** One more line of context: "2.2× the daily pace". Leave it out when there is none. */
  detail?: string;
};

/**
 * The small dark box a chart shows beside the point being inspected (board
 * 06.2): when, the value, and one line of detail.
 *
 * It is dark on purpose. Text tooltips use the kit `Tooltip` in the brand
 * indigo; chart tooltips sit on the `popover` surface so the colored marks
 * of the chart stay the brightest thing in view (owner decision).
 *
 * It only draws. The chart decides when it shows and where: give it a
 * position with `className` and `style` (see `placeTooltip`). It never
 * takes the pointer, so it cannot get in the way of the chart under it.
 *
 * Spacing: in Figma the 1px outline takes room in the layout (the box is
 * 82px tall for 80px of padding and text), and a CSS border does the same,
 * so the padding is the Figma padding as it stands: 10px and 12px.
 *
 * It is not announced by itself. The chart that shows it says the same
 * words through its own live region and data table.
 */
function ChartTooltip({ when, value, detail, className, ...props }: ChartTooltipProps) {
  return (
    <div
      data-slot="chart-tooltip"
      className={cn(
        "border-border bg-popover pointer-events-none flex w-max flex-col gap-0.5 rounded-md border px-3 py-2.5 whitespace-nowrap shadow-md",
        className,
      )}
      {...props}
    >
      <span data-slot="chart-tooltip-when" className="text-axis text-muted-foreground uppercase">
        {when}
      </span>
      <span data-slot="chart-tooltip-value" className="text-title-md text-popover-foreground">
        {value}
      </span>
      {detail ? (
        <span data-slot="chart-tooltip-detail" className="text-caption text-muted-foreground">
          {detail}
        </span>
      ) : null}
    </div>
  );
}

export { ChartTooltip };
export type { ChartTooltipProps };
