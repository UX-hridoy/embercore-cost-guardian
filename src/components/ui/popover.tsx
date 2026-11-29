"use client";

import { Popover as PopoverPrimitive } from "radix-ui";
import type { ComponentProps } from "react";

import { usePortalContainer } from "@/components/ui/portal-container";
import { cn } from "@/lib/utils";

/**
 * A small floating panel attached to the control that opens it, for
 * content richer than a menu: the notifications list. The page behind
 * stays usable.
 *
 * - `open` and `onOpenChange` (or `defaultOpen`): whether it is showing.
 *   Rarely needed; it opens and closes by itself.
 *
 * Behavior: focus moves into the panel when it opens; Escape or a click
 * outside closes it and returns focus to the trigger.
 */
function Popover(props: ComponentProps<typeof PopoverPrimitive.Root>) {
  return <PopoverPrimitive.Root {...props} />;
}

/** The control that opens the panel. Use `asChild` to put it on a `Button`. */
function PopoverTrigger(props: ComponentProps<typeof PopoverPrimitive.Trigger>) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />;
}

/**
 * The panel surface, the same as a menu: the `popover` fill, a `border`
 * outline, 8px corners and the medium shadow. 320px wide with 16px of
 * padding, as the kit Popover. A panel with its own sections, such as
 * Notifications (400px, header, list, footer), sets its width and
 * `className="p-0"`.
 *
 * Figma draws the 1px outline inside the shape, so the padding here is the
 * Figma padding minus 1px.
 *
 * Screen readers treat it as a dialog, so give it a name: `aria-label`, or
 * `aria-labelledby` pointing at its heading.
 *
 * - `side`: "bottom" (default), "top", "left" or "right" of the trigger.
 *   It flips by itself when there is no room.
 * - `sideOffset`: distance from the trigger, in pixels. 6 by default, as
 *   on board 06.1.
 * - `align`: "start" (default), "center" or "end" of the trigger.
 *
 * It fades in and out quickly; the fade is skipped for people who ask
 * their system for reduced motion.
 */
function PopoverContent({
  className,
  sideOffset = 6,
  align = "start",
  ...props
}: ComponentProps<typeof PopoverPrimitive.Content>) {
  const container = usePortalContainer();

  return (
    <PopoverPrimitive.Portal container={container}>
      <PopoverPrimitive.Content
        data-slot="popover-content"
        sideOffset={sideOffset}
        align={align}
        className={cn(
          "border-border bg-popover text-popover-foreground z-50 w-80 rounded-md border p-3.75 shadow-md outline-none",
          "data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out motion-reduce:animate-none",
          className,
        )}
        {...props}
      />
    </PopoverPrimitive.Portal>
  );
}

export { Popover, PopoverContent, PopoverTrigger };
