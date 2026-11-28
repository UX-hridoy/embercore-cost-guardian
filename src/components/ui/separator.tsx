"use client";

import { Separator as SeparatorPrimitive } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

type SeparatorProps = ComponentProps<typeof SeparatorPrimitive.Root>;

/**
 * A 1px dividing line in the border color, mirroring the Figma Separator
 * (Orientation: Horizontal or Vertical).
 *
 * - `orientation`: "horizontal" (default) fills the width; "vertical" fills
 *   the height of its row, so the row needs a height.
 * - `decorative`: true by default, which hides the line from screen readers
 *   because it only separates things visually. Set it to false when the
 *   line marks a real boundary between two groups of content; it is then
 *   announced as a separator.
 */
function Separator({
  className,
  orientation = "horizontal",
  decorative = true,
  ...props
}: SeparatorProps) {
  return (
    <SeparatorPrimitive.Root
      data-slot="separator"
      decorative={decorative}
      orientation={orientation}
      className={cn(
        "bg-border shrink-0",
        "data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full",
        "data-[orientation=vertical]:h-full data-[orientation=vertical]:w-px",
        className,
      )}
      {...props}
    />
  );
}

export { Separator };
export type { SeparatorProps };
