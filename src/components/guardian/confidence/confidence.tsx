import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

type ConfidenceProps = Omit<ComponentProps<"span">, "children"> & {
  /**
   * How many of the five idle signals agree. A whole number from 0 to 5;
   * anything outside that range is brought to the nearest end, and a
   * fraction is rounded.
   */
  signals: number;
  /**
   * The level in a word: "High", "Medium" or "Low". It comes with the
   * finding, because the level is not always a plain count (it is capped
   * at Medium when some signals cannot be read).
   */
  label: string;
};

/**
 * The agent always weighs the same five idle signals (see
 * `plan/agent-behavior.md`), so the meter always has five ticks.
 */
const SIGNAL_COUNT = 5;

/** A whole number of signals between 0 and 5. Not a number counts as 0. */
function countSignals(signals: number): number {
  if (Number.isNaN(signals)) return 0;
  return Math.min(SIGNAL_COUNT, Math.max(0, Math.round(signals)));
}

/**
 * How many of the idle signals agree, as ticks plus a word. Used in the
 * Confidence column of the findings table.
 *
 * Confidence is a counted level. It is never shown, or read out, as a
 * percentage.
 *
 * The ticks are decoration. A screen reader gets the word followed by the
 * count in plain text: "High, 5 of 5 signals".
 */
function Confidence({ signals, label, className, ...props }: ConfidenceProps) {
  const agreeing = countSignals(signals);

  return (
    <span
      data-slot="confidence"
      className={cn("inline-flex items-center gap-2", className)}
      {...props}
    >
      <span data-slot="confidence-ticks" aria-hidden="true" className="flex gap-0.5">
        {Array.from({ length: SIGNAL_COUNT }, (_, index) => (
          <span
            key={index}
            data-filled={index < agreeing}
            className={cn(
              "h-3 w-0.75 rounded-full",
              index < agreeing ? "bg-data-primary" : "bg-data-track",
            )}
          />
        ))}
      </span>
      <span className="text-foreground text-sm font-medium whitespace-nowrap">
        {label}
        <span className="sr-only">{`, ${agreeing} of ${SIGNAL_COUNT} signals`}</span>
      </span>
    </span>
  );
}

export { Confidence };
export type { ConfidenceProps };
