import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** The outline of what is loading. */
type SkeletonShape = "line" | "block" | "circle";

const shapeClass: Record<SkeletonShape, string> = {
  /** One line of text: 160 × 12px, 4px corners. */
  line: "rounded-skeleton h-3 w-40",
  /** A figure, a button, a chart: 160 × 44px, 6px corners. */
  block: "h-11 w-40 rounded-sm",
  /** An avatar or an icon tile: 36px across. */
  circle: "size-9 rounded-full",
};

type SkeletonProps = Omit<ComponentProps<"div">, "children"> & {
  /** "line" (default), "block" or "circle". */
  shape?: SkeletonShape;
};

/**
 * A placeholder shape shown while data loads.
 *
 * Give each one the size of what will replace it, with a class (`h-6.5
 * w-24`), so nothing jumps when the data arrives. The sizes built in are
 * the ones on the Figma component.
 *
 * Motion: it stays invisible for the first 200ms, so a fast load never
 * flashes grey shapes, then a soft highlight sweeps across it. With
 * `prefers-reduced-motion` the wait stays and the sweep is not drawn.
 *
 * It is hidden from screen readers. Announcing that something is loading
 * is the job of whoever shows the skeletons: put `aria-busy="true"` on the
 * region that is loading and take it off when the data is in.
 */
function Skeleton({ shape = "line", className, ...props }: SkeletonProps) {
  return (
    <div
      data-slot="skeleton"
      data-shape={shape}
      aria-hidden="true"
      className={cn(
        "bg-data-track/55 animate-skeleton motion-safe:overlay-shimmer shrink-0",
        "motion-reduce:animate-skeleton-still",
        shapeClass[shape],
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton };
export type { SkeletonProps, SkeletonShape };
