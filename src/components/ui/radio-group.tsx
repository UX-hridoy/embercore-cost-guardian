"use client";

import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { useId, type ComponentProps, type ReactNode } from "react";

import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/**
 * A set of options where exactly one is chosen, stacked 16px apart as in
 * the "Dismiss with a reason" dialog.
 *
 * - `value` and `onValueChange`: control the choice from outside. Or set
 *   `defaultValue` and let the group keep its own state.
 * - `disabled`: switches every option off.
 *
 * Give the group an `aria-label` (or `aria-labelledby`) that says what is
 * being chosen.
 *
 * Keyboard: Tab moves into the group, the arrow keys move between options
 * and choose as they go. Disabled options are skipped.
 */
function RadioGroup({ className, ...props }: ComponentProps<typeof RadioGroupPrimitive.Root>) {
  return (
    <RadioGroupPrimitive.Root
      data-slot="radio-group"
      className={cn("grid gap-4", className)}
      {...props}
    />
  );
}

type RadioGroupItemProps = ComponentProps<typeof RadioGroupPrimitive.Item> & {
  /**
   * The option's title beside the circle. Clicking it chooses the option.
   * Leave it out only when the option is named with `aria-label`.
   */
  label?: ReactNode;
  /**
   * A quieter line under the title saying what the option does. Screen
   * readers read it after the title. Needs `label`.
   */
  description?: ReactNode;
};

/**
 * One option in a `RadioGroup`, mirroring the Figma "Radio / Item": a 16px
 * circle and, 12px away, a title with an optional description line.
 *
 * States:
 * - not chosen: a `border` outline over a 30% `input` fill
 * - chosen: the same circle with an 8px `primary` dot inside
 * - focus: the outline turns to the ring color with a 3px ring around it
 * - disabled: the circle at half opacity and the title at 70%
 *
 * - `value`: what the group reports when this option is chosen.
 * - `disabled`: this option cannot be chosen.
 * - `className` goes on the circle itself.
 */
function RadioGroupItem({ className, label, description, id, ...props }: RadioGroupItemProps) {
  const generatedId = useId();
  const circleId = id ?? generatedId;
  const descriptionId = `${circleId}-description`;
  const hasDescription = label != null && description != null;

  const circle = (
    <RadioGroupPrimitive.Item
      data-slot="radio-group-item"
      id={circleId}
      aria-describedby={hasDescription ? descriptionId : undefined}
      className={cn(
        "border-border bg-input/30 inline-flex size-4 shrink-0 items-center justify-center rounded-full border shadow-xs",
        "transition-[border-color,box-shadow] outline-none motion-reduce:transition-none",
        /* Figma drops the small shadow on the chosen circle. */
        "data-[state=checked]:shadow-none",
        "focus-visible:border-ring focus-visible:ring-ring/55 focus-visible:ring-focus",
        "disabled:pointer-events-none disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <RadioGroupPrimitive.Indicator
        data-slot="radio-group-indicator"
        className="bg-primary size-2 rounded-full"
      />
    </RadioGroupPrimitive.Item>
  );

  if (label == null) return circle;

  return (
    <div data-slot="radio-group-field" className="group/radio flex items-start gap-3">
      {circle}
      {/* 1px down, so the 14px title lines up with the 16px circle, as in Figma. */}
      <div className="flex min-w-0 flex-col gap-1.5 pt-px">
        <Label htmlFor={circleId} className="group-has-disabled/radio:opacity-70">
          {label}
        </Label>
        {hasDescription ? (
          <p id={descriptionId} className="text-muted-foreground text-sm">
            {description}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export { RadioGroup, RadioGroupItem };
export type { RadioGroupItemProps };
