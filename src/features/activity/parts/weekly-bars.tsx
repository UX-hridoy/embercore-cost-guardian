import { cn } from "@/lib/utils";

import type { WeekBar } from "../model/summary-view";

/**
 * The weekly trend under "Saved" (Figma 05.1, "Weekly Trend"): one bar
 * per week of the month, as tall as its share of the best week, the
 * current week brighter, each labelled under it ("W1 · $180").
 *
 * The bars are decoration: the labels under them say the same in words,
 * and are read as one list ("Week 1 · $180").
 *
 * A bar's height is the one inline style, because it comes from data. A
 * week with savings is never shorter than 2px, so it never disappears.
 */
export function WeeklyBars({ weeks }: { weeks: readonly WeekBar[] }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div aria-hidden="true" className="flex h-12 items-end gap-2">
        {weeks.map((week) => (
          <span
            key={week.short}
            className={cn(
              "min-w-0 flex-1 rounded-[3px]",
              week.current ? "bg-data-primary" : "bg-data-muted",
              week.percent > 0 && "min-h-0.5",
            )}
            style={{ height: `${week.percent}%` }}
          />
        ))}
      </div>
      <ul aria-label="Saved per week" className="text-axis text-muted-foreground flex gap-2">
        {weeks.map((week) => (
          <li key={week.short} className="min-w-0 flex-1">
            <span aria-hidden="true">{week.short}</span>
            <span className="sr-only">{week.long}</span> · {week.amount}
          </li>
        ))}
      </ul>
    </div>
  );
}
