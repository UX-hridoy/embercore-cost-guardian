"use client";

import { Tooltip as TooltipPrimitive } from "radix-ui";
import type { ComponentProps } from "react";

import { usePortalContainer } from "@/components/ui/portal-container";
import { cn } from "@/lib/utils";

/**
 * Shares one hover delay between every tooltip inside it. Wrap the app (or
 * a story) in it once.
 *
 * - `delayDuration`: how long the pointer rests before a tooltip opens, in
 *   milliseconds. 0 by default: it opens at once.
 */
function TooltipProvider({
  delayDuration = 0,
  ...props
}: ComponentProps<typeof TooltipPrimitive.Provider>) {
  return (
    <TooltipPrimitive.Provider
      data-slot="tooltip-provider"
      delayDuration={delayDuration}
      {...props}
    />
  );
}

/**
 * One tooltip: a trigger and the text it reveals. It opens on hover and on
 * keyboard focus, and closes on Escape. Pass `open` to control it yourself.
 */
function Tooltip(props: ComponentProps<typeof TooltipPrimitive.Root>) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />;
}

/**
 * The element the tooltip describes. It must be focusable so keyboard users
 * can reach the tooltip. Use `asChild` to put the behavior on your own
 * button or link instead of an extra `<button>`.
 */
function TooltipTrigger(props: ComponentProps<typeof TooltipPrimitive.Trigger>) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />;
}

/**
 * The tooltip bubble, mirroring the Figma Tooltip: the brand indigo
 * surface, 12px text, 8px corners and a small arrow pointing at the
 * trigger. Text only; it is for the full version of something cut off.
 *
 * - `side`: "top" (default), "bottom", "left" or "right" of the trigger.
 *   It flips by itself when there is no room.
 * - `sideOffset`: extra distance from the trigger, in pixels. 0 by default;
 *   the arrow already keeps the bubble clear of the trigger.
 *
 * It appears without animation, so there is nothing to switch off for
 * `prefers-reduced-motion`.
 */
function TooltipContent({
  className,
  sideOffset = 0,
  children,
  ...props
}: ComponentProps<typeof TooltipPrimitive.Content>) {
  const container = usePortalContainer();

  return (
    <TooltipPrimitive.Portal container={container}>
      <TooltipPrimitive.Content
        data-slot="tooltip-content"
        sideOffset={sideOffset}
        className={cn(
          "bg-primary text-primary-foreground z-50 w-fit rounded-md px-3 py-1.5 text-xs text-balance",
          "max-w-(--radix-tooltip-content-available-width)",
          className,
        )}
        {...props}
      >
        {children}
        {/* A 10px square turned 45°, sitting 1px inside the bubble's edge, as in Figma. */}
        <TooltipPrimitive.Arrow className="bg-primary fill-primary z-50 -mt-px size-2.5 -translate-y-1/2 rotate-45 rounded-xs" />
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  );
}

export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger };
