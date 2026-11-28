import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** Whether the cluster is working or wasting money. It decides the color. */
type GpuBarsState = "busy" | "idle";

const stateClass: Record<GpuBarsState, { track: string; level: string }> = {
  /** Indigo on the plain track: the GPUs are doing work. */
  busy: { track: "bg-data-track", level: "bg-data-primary" },
  /** Ember on an ember tint: the GPUs are idle and costing money. */
  idle: { track: "bg-money-wasted-subtle", level: "bg-money-wasted" },
};

/** Figma draws at most four bars; a bigger cluster relies on the text beside it. */
const MAX_BARS = 4;

type GpuBarsProps = Omit<ComponentProps<"span">, "children" | "role"> & {
  /** "busy" (indigo) or "idle" (ember). The words beside the bars must say the same. */
  state: GpuBarsState;
  /**
   * How busy each GPU is, from 0 to 100, one number per GPU. Only the
   * first four are drawn. A number below 0 counts as 0, above 100 as 100,
   * and something that is not a number as 0.
   */
  utilization: readonly number[];
  /**
   * What the bars show, in words, for screen readers: "3 of 3 GPUs idle".
   * Leave it out when text right beside the bars already says the same
   * thing (as a Resource Row does); the bars are then decoration and are
   * hidden from screen readers, so nothing is read twice.
   */
  label?: string;
};

/** Keeps a reading inside 0 to 100. Anything that is not a number counts as 0. */
function clampPercent(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

/**
 * One to four small upright bars, one per GPU, each filled from the bottom
 * to how busy that GPU is. Used in the cluster list.
 *
 * Each bar is 6px wide and 24px tall with 4px between bars, as in Figma.
 * The fill height is the one inline style here, because it comes from
 * data. A fill is never shorter than 3px, the shortest one Figma draws, so
 * a GPU at 0% still shows a mark instead of an empty track.
 *
 * To assistive technology the whole group is one image named by `label`,
 * or nothing at all when `label` is left out.
 */
function GpuBars({ state, utilization, label, className, ...props }: GpuBarsProps) {
  const { track, level } = stateClass[state];

  return (
    <span
      data-slot="gpu-bars"
      data-state={state}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("inline-flex shrink-0 gap-1", className)}
      {...props}
    >
      {utilization.slice(0, MAX_BARS).map((reading, index) => (
        <span
          key={index}
          data-slot="gpu-bar"
          className={cn("flex h-6 w-1.5 flex-col justify-end rounded-full", track)}
        >
          <span
            data-slot="gpu-bar-level"
            className={cn("min-h-0.75 rounded-full", level)}
            style={{ height: `${clampPercent(reading)}%` }}
          />
        </span>
      ))}
    </span>
  );
}

export { GpuBars };
export type { GpuBarsProps, GpuBarsState };
