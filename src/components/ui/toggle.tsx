"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { Toggle as TogglePrimitive } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/**
 * Class names for every look a toggle can have, mirroring the Figma Toggle
 * (Variant × Size). `cva` picks the right set from the props.
 *
 * Every toggle carries a 1px border, see-through unless the variant colors
 * it, so both variants are the same size. Figma draws that line inside the
 * shape, so the horizontal padding here is the Figma padding minus 1px.
 *
 * States:
 * - hover (only while off): the `muted` fill
 * - on (Figma "Pressed"): the `accent` fill
 * - focus: a 3px ring; the outline variant also colors its border
 * - disabled: half opacity, not clickable
 */
const toggleVariants = cva(
  [
    "inline-flex items-center justify-center gap-2 rounded-md border border-transparent",
    "text-foreground text-sm font-medium whitespace-nowrap",
    "transition-[background-color,border-color,box-shadow,color] outline-none motion-reduce:transition-none",
    "focus-visible:ring-ring/55 focus-visible:ring-focus",
    "disabled:pointer-events-none disabled:opacity-50",
    "data-[state=on]:bg-accent",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        /** No outline: for toolbars, where the toggles sit on their own surface. */
        default: "data-[state=off]:hover:bg-muted data-[state=off]:hover:text-muted-foreground",
        /** Outlined: the time range and the autonomy choice. */
        outline: [
          "border-input bg-background shadow-xs",
          "data-[state=off]:hover:bg-muted data-[state=off]:hover:text-accent-foreground",
          "data-[state=off]:disabled:bg-transparent",
          "focus-visible:border-ring",
        ],
      },
      size: {
        /* 10px side padding at both sizes: 9px plus the 1px border. */
        default: "h-9 px-2.25",
        sm: "h-8 px-2.25",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

type ToggleProps = ComponentProps<typeof TogglePrimitive.Root> &
  VariantProps<typeof toggleVariants>;

/**
 * A button that stays on or off, like Bold in a text editor. Screen readers
 * announce it as a button that is "pressed" or "not pressed".
 *
 * For a set of options where one is chosen (the time range, the autonomy
 * choice), use `ToggleGroup` instead.
 *
 * - `variant`: "default" (no outline) or "outline".
 * - `size`: "default" (36px high) or "sm" (32px).
 * - `pressed` and `onPressedChange`: control it from outside. Or set
 *   `defaultPressed` and let it keep its own state.
 * - `disabled`: cannot be changed.
 *
 * A toggle holding only an icon needs an `aria-label`.
 */
function Toggle({ className, variant = "default", size = "default", ...props }: ToggleProps) {
  return (
    <TogglePrimitive.Root
      data-slot="toggle"
      data-variant={variant}
      data-size={size}
      className={cn(toggleVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { Toggle, toggleVariants };
export type { ToggleProps };
