"use client";

import { Check } from "lucide-react";
import { Checkbox as CheckboxPrimitive } from "radix-ui";
import { useId, type ComponentProps, type ReactNode } from "react";

import { Icon } from "@/components/ui/icon";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type CheckboxProps = ComponentProps<typeof CheckboxPrimitive.Root> & {
  /**
   * The text beside the box, for example a resource name. Clicking it
   * ticks the box. Leave it out only when the box is named another way
   * (`aria-label`, or a `Label` placed elsewhere).
   */
  label?: ReactNode;
  /**
   * A quieter second line under the label, for example "1 × A100 · steady".
   * Screen readers read it after the label. Needs `label`.
   */
  description?: ReactNode;
};

/**
 * A box that is ticked or not, mirroring the Figma Checkbox: a 16px box
 * with 4px corners, and beside it (8px away) a label with an optional
 * description line.
 *
 * States:
 * - unticked: a soft `input` outline over a 30% `input` fill
 * - ticked: filled with the brand `primary`, with a white tick
 * - focus: the outline turns to the ring color with a 3px ring around it
 * - disabled: the box at half opacity and the label at 70%, as in Figma;
 *   the description stays as it is, so it can say why ("Already protected")
 *
 * - `checked` and `onCheckedChange`: control it from outside. Or set
 *   `defaultChecked` and let it keep its own state.
 * - `disabled`: cannot be changed.
 * - `className` goes on the box itself.
 *
 * Keyboard: Space ticks and unticks it.
 */
function Checkbox({ className, label, description, id, ...props }: CheckboxProps) {
  const generatedId = useId();
  const boxId = id ?? generatedId;
  const descriptionId = `${boxId}-description`;
  const hasDescription = label != null && description != null;

  const box = (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      id={boxId}
      aria-describedby={hasDescription ? descriptionId : undefined}
      className={cn(
        "border-input bg-input/30 rounded-checkbox inline-flex size-4 shrink-0 items-center justify-center border shadow-sm",
        "transition-[background-color,border-color,box-shadow] outline-none motion-reduce:transition-none",
        "data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground",
        "focus-visible:border-ring focus-visible:ring-ring/55 focus-visible:ring-focus",
        "disabled:pointer-events-none disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator data-slot="checkbox-indicator" className="flex">
        <Icon icon={Check} className="size-3.5" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );

  if (label == null) return box;

  return (
    <div data-slot="checkbox-field" className="group/checkbox flex items-start gap-2">
      {box}
      <div className="flex min-w-0 flex-col gap-1.5">
        <Label htmlFor={boxId} className="group-has-disabled/checkbox:opacity-70">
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

export { Checkbox };
export type { CheckboxProps };
