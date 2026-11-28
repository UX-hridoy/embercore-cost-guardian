"use client";

import { Label as LabelPrimitive } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/**
 * The visible name of a form control, mirroring the "Label" text in the
 * Figma Input, Select, Checkbox and Radio components: 14px medium on a 14px
 * line.
 *
 * Point it at its control with `htmlFor`, using the control's `id`. That
 * link gives the control its name for screen readers, and makes a click on
 * the label focus or switch the control.
 *
 * `Checkbox` and `RadioGroupItem` draw their own label when given a `label`
 * prop; use this component for inputs, selects and switches.
 */
function Label({ className, ...props }: ComponentProps<typeof LabelPrimitive.Root>) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn("text-foreground text-sm leading-none font-medium select-none", className)}
      {...props}
    />
  );
}

export { Label };
