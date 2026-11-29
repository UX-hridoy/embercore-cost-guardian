"use client";

import { ScrollArea as ScrollAreaPrimitive } from "radix-ui";
import { useLayoutEffect, useRef, useState, type ComponentProps } from "react";

import { cn } from "@/lib/utils";

type ScrollAreaProps = ComponentProps<typeof ScrollAreaPrimitive.Root> & {
  /**
   * Which way the content can scroll: "vertical" (default), "horizontal"
   * or "both". A bar appears only on a side where the content overflows.
   */
  orientation?: "vertical" | "horizontal" | "both";
  /**
   * A name for the scrolling region, for example "Clusters". Give it
   * whenever the content can overflow and holds nothing a keyboard can
   * focus (plain rows of text). While the content overflows, the region
   * then becomes a Tab stop that the arrow keys scroll, announced by this
   * name, and shows the kit focus ring inside its edge. Leave it out when
   * the content has its own buttons or links: focus moving through them
   * scrolls the region already.
   */
  label?: string;
};

/**
 * A box that scrolls its content with a designed scrollbar: a rounded
 * `input`-colored thumb on a see-through track, the same colors the
 * browser's own scrollbars get from the global style. Use it where the bar
 * must look identical in every browser, such as the lists in the zone
 * cards. Everywhere else a plain `overflow-auto` is enough.
 *
 * Give it a height (or a maximum height) with a class; it scrolls when its
 * content is larger. The bar is 10px thick with a 6px thumb, lies over the
 * edge of the content without taking room from it, and is shown for as
 * long as the content overflows.
 *
 * Scrolling itself is the browser's, so the wheel, touch and keyboard
 * behave as usual, and nothing is animated.
 */
function ScrollArea({
  className,
  children,
  orientation = "vertical",
  label,
  type = "auto",
  ...props
}: ScrollAreaProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [overflows, setOverflows] = useState(false);

  // Watch the box and its content, so the Tab stop exists only while there
  // is something to scroll to. Measured once before the first paint, so an
  // overflowing list is reachable from the start, then on every resize.
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const measure = () => {
      setOverflows(
        viewport.scrollHeight > viewport.clientHeight ||
          viewport.scrollWidth > viewport.clientWidth,
      );
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    if (viewport.firstElementChild) observer.observe(viewport.firstElementChild);
    return () => observer.disconnect();
  }, []);

  const focusable = label !== undefined && overflows;

  return (
    <ScrollAreaPrimitive.Root
      data-slot="scroll-area"
      type={type}
      className={cn("relative overflow-hidden", className)}
      {...props}
    >
      <ScrollAreaPrimitive.Viewport
        ref={viewportRef}
        data-slot="scroll-area-viewport"
        role={label ? "region" : undefined}
        aria-label={label}
        tabIndex={focusable ? 0 : undefined}
        className={cn(
          "size-full rounded-[inherit] outline-none",
          "focus-visible:ring-ring/55 focus-visible:ring-focus focus-visible:ring-inset",
        )}
      >
        {children}
      </ScrollAreaPrimitive.Viewport>
      {orientation !== "horizontal" && <ScrollBar orientation="vertical" />}
      {orientation !== "vertical" && <ScrollBar orientation="horizontal" />}
      <ScrollAreaPrimitive.Corner />
    </ScrollAreaPrimitive.Root>
  );
}

/** One scrollbar: a 10px see-through track holding the 6px rounded thumb. */
function ScrollBar({
  orientation,
}: Pick<ComponentProps<typeof ScrollAreaPrimitive.Scrollbar>, "orientation">) {
  return (
    <ScrollAreaPrimitive.Scrollbar
      data-slot="scroll-area-scrollbar"
      orientation={orientation}
      className={cn(
        "flex touch-none p-0.5 select-none",
        orientation === "vertical" ? "h-full w-2.5" : "h-2.5 flex-col",
      )}
    >
      <ScrollAreaPrimitive.Thumb
        data-slot="scroll-area-thumb"
        className="bg-input relative flex-1 rounded-full"
      />
    </ScrollAreaPrimitive.Scrollbar>
  );
}

export { ScrollArea };
export type { ScrollAreaProps };
