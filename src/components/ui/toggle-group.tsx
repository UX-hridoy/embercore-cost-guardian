"use client";

import type { VariantProps } from "class-variance-authority";
import { ToggleGroup as ToggleGroupPrimitive } from "radix-ui";
import { createContext, useContext, type ComponentProps } from "react";

import { toggleVariants } from "@/components/ui/toggle";
import { cn } from "@/lib/utils";

type ToggleLook = VariantProps<typeof toggleVariants>;

/** Hands the group's variant and size down to its items. */
const ToggleGroupContext = createContext<ToggleLook>({
  variant: "default",
  size: "default",
});

type ToggleGroupProps = ComponentProps<typeof ToggleGroupPrimitive.Root> & ToggleLook;

/**
 * A row of toggles that work as one control, 4px apart, as the Time Range
 * and the autonomy choice are drawn in Figma.
 *
 * - `type="single"`: one option is on, like radio buttons. Screen readers
 *   announce each option as a radio button. Pressing the option that is
 *   already on would switch it off, so when exactly one must stay chosen,
 *   ignore the empty value:
 *   `onValueChange={(next) => { if (next) setValue(next); }}`
 * - `type="multiple"`: any number can be on.
 * - `variant` and `size`: the look of every item, the same options as
 *   `Toggle`.
 * - `value` and `onValueChange` (or `defaultValue`): which option is on.
 * - `disabled`: switches the whole group off.
 *
 * Give the group an `aria-label` that says what is being chosen.
 *
 * Keyboard: Tab moves into the group, the arrow keys move between options,
 * Space or Enter chooses one. Disabled options are skipped.
 */
function ToggleGroup({
  className,
  variant = "default",
  size = "default",
  children,
  ...props
}: ToggleGroupProps) {
  return (
    <ToggleGroupPrimitive.Root
      data-slot="toggle-group"
      data-variant={variant}
      data-size={size}
      className={cn("flex w-fit items-center gap-1", className)}
      {...props}
    >
      <ToggleGroupContext.Provider value={{ variant, size }}>
        {children}
      </ToggleGroupContext.Provider>
    </ToggleGroupPrimitive.Root>
  );
}

/**
 * One option in a `ToggleGroup`. It takes its look from the group.
 *
 * - `value`: the name the group reports when this option is chosen.
 * - `disabled`: this option cannot be chosen and is skipped by the arrow
 *   keys.
 */
function ToggleGroupItem({
  className,
  ...props
}: ComponentProps<typeof ToggleGroupPrimitive.Item>) {
  const { variant, size } = useContext(ToggleGroupContext);

  return (
    <ToggleGroupPrimitive.Item
      data-slot="toggle-group-item"
      data-variant={variant}
      data-size={size}
      className={cn(toggleVariants({ variant, size }), "shrink-0", className)}
      {...props}
    />
  );
}

export { ToggleGroup, ToggleGroupItem };
export type { ToggleGroupProps };
