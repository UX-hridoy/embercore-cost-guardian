"use client";

import { Switch as SwitchPrimitive } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/**
 * An on/off setting that takes effect at once, mirroring the Figma Switch:
 * a 36 × 20px track with a 16px thumb that slides 16px.
 *
 * States:
 * - off: the track is the `input` color at 80%, the thumb sits on the left
 * - on: the track is the brand `primary`, the thumb sits on the right
 * - focus: a ring-colored outline with a 3px ring around it
 * - disabled: half opacity, cannot be switched
 *
 * Screen readers announce it as a switch that is on or off. Give it a name
 * with a `Label` whose `htmlFor` is this switch's `id`, or `aria-label`.
 *
 * - `checked` and `onCheckedChange`: control it from outside. Or set
 *   `defaultChecked` and let it keep its own state.
 * - `disabled`: cannot be changed.
 *
 * Keyboard: Space or Enter switches it. The slide is skipped for people
 * who ask their system for reduced motion.
 */
function Switch({ className, ...props }: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        /* A 1px see-through border becomes the focus outline; with 1px of padding the thumb sits 2px in, as in Figma. */
        "inline-flex h-5 w-9 shrink-0 items-center rounded-full border border-transparent p-px",
        "transition-[background-color,border-color,box-shadow] outline-none motion-reduce:transition-none",
        "data-[state=checked]:bg-primary data-[state=unchecked]:bg-input/80",
        "focus-visible:border-ring focus-visible:ring-ring/55 focus-visible:ring-focus",
        "disabled:pointer-events-none disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          "bg-background pointer-events-none block size-4 rounded-full shadow-lg",
          "transition-transform motion-reduce:transition-none",
          "data-[state=checked]:translate-x-4 data-[state=unchecked]:translate-x-0",
        )}
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
