import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/**
 * Class names for every look a badge can have, mirroring the Figma Badge
 * (Variant). A badge is a 24px pill: 12px semibold text, an optional 12px
 * icon before it, 4px between them.
 *
 * Figma draws the 1px outline inside the pill, so the padding here is the
 * Figma padding (4px and 10px) minus that 1px border.
 *
 * States:
 * - hover: only when the badge is a link (`asChild` around an `<a>`); the
 *   filled looks darken, as in Figma. A plain badge does not react.
 * - focus: a 3px ring, also only reachable when the badge is a link.
 */
const badgeVariants = cva(
  [
    "inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full",
    "border border-transparent px-2.25 py-0.75 text-xs font-semibold whitespace-nowrap",
    "transition-[background-color,border-color,box-shadow,color] outline-none motion-reduce:transition-none",
    "focus-visible:ring-ring/55 focus-visible:ring-focus",
    "[&>svg]:pointer-events-none [&>svg]:size-3",
  ],
  {
    variants: {
      variant: {
        /** Filled indigo. Marks the thing that needs the reader: "Needs you". */
        default: [
          "bg-primary text-primary-foreground inset-shadow-raised",
          "[a&]:hover:overlay-scrim-20",
        ],
        /** A quiet filled pill on a raised surface. */
        secondary: [
          "bg-secondary text-secondary-foreground inset-shadow-raised-soft",
          "focus-visible:border-ring",
        ],
        /** The everyday label: type, status and confidence in the findings table. */
        outline: "border-border bg-background text-foreground focus-visible:border-ring",
        /** Failure or risk. */
        destructive: [
          "bg-destructive/70 text-destructive-foreground inset-shadow-raised",
          "focus-visible:ring-destructive/40 [a&]:hover:bg-destructive/90",
        ],
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

type BadgeProps = ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & {
    /**
     * Render the badge's look on the child element instead of a `<span>`,
     * for example on a link.
     */
    asChild?: boolean;
  };

/**
 * A small pill that labels something: a type, a status, a confidence level.
 *
 * Always give it text. An icon may sit before the text (put an `Icon` first
 * in the children; it is drawn at 12px), but meaning is never carried by the
 * icon or the color alone.
 */
function Badge({ className, variant = "default", asChild = false, ...props }: BadgeProps) {
  const Comp = asChild ? Slot.Root : "span";

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge };
export type { BadgeProps };
