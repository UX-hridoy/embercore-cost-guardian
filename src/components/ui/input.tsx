import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/**
 * A single-line text field, mirroring the box of the Figma Input: 36px
 * high, 8px corners, a soft `input` outline over a 30% `input` fill.
 *
 * Figma draws the 1px outline inside the shape, so the padding here is the
 * Figma padding (12px at the sides) minus 1px.
 *
 * States:
 * - empty: the placeholder in the muted text color
 * - filled: the value in the main text color
 * - focus: the outline turns to the ring color with a 3px ring around it
 * - error (`aria-invalid`): a red outline; with focus, a red ring
 * - disabled: half opacity, cannot be typed in
 *
 * Naming and messages are wired by whoever places the field:
 * - a name: a `Label` whose `htmlFor` is this input's `id`, or `aria-label`
 * - a description or error message: put its element's `id` in
 *   `aria-describedby`, so screen readers read it with the field
 * - an error: set `aria-invalid` and show a message in `text-destructive`
 *   that says what is wrong. Red alone is never the whole message; the
 *   words carry it.
 *
 * It fills the width of its container; size the container.
 */
function Input({ className, type = "text", ...props }: ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "border-input bg-input/30 text-foreground h-9 w-full min-w-0 rounded-md border px-2.75 py-0.75 text-sm shadow-xs",
        "transition-[border-color,box-shadow] outline-none motion-reduce:transition-none",
        "placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground",
        "focus-visible:border-ring focus-visible:ring-ring/55 focus-visible:ring-focus",
        "aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/40",
        "disabled:pointer-events-none disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
