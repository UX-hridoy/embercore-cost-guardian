"use client";

import { Slot } from "radix-ui";
import { useLayoutEffect, useRef, useState, type ComponentProps, type ReactElement } from "react";

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

type TruncatedTextProps = Omit<ComponentProps<"span">, "children"> & {
  /** The full text. It stays on one line and ends with "…" when it does not fit. */
  text: string;
} & (
    | {
        asChild?: false;
        children?: never;
      }
    | {
        /**
         * Put the behavior on the child element instead of a `<span>`: a
         * link or button that shows `text`. That element is already a Tab
         * stop, so no extra one is added.
         */
        asChild: true;
        /** The one link or button that shows `text`. */
        children: ReactElement;
      }
  );

/**
 * One line of text that is cut off with "…" when it is too long for its
 * place, and then shows the full text in the kit Tooltip. This is the rule
 * from board 06.2 for every name and amount in a list row.
 *
 * Text that fits is plain text: no tooltip and no Tab stop. Text that is
 * cut off becomes a Tab stop with the kit focus ring, so a keyboard user
 * can read the full text too. Finding out whether it fits needs a
 * measurement in the browser, which is why this is a client component.
 *
 * It fills the width its parent gives it. In a flex row or grid, the
 * parent cell needs `min-w-0`, or the text pushes the cell wider instead
 * of being cut off.
 *
 * While the text is cut off the element carries `data-cut-off`, so a
 * parent can style that case.
 */
function TruncatedText({
  text,
  asChild = false,
  className,
  children,
  ...props
}: TruncatedTextProps) {
  const textRef = useRef<HTMLElement>(null);
  const [isCutOff, setIsCutOff] = useState(false);
  const [isTooltipOpen, setIsTooltipOpen] = useState(false);

  // Watch the element, so the tooltip and the Tab stop exist only while the
  // text is cut off. Measured once before the first paint, then whenever
  // the element changes size.
  useLayoutEffect(() => {
    const textElement = textRef.current;
    if (!textElement) return;

    const measure = () => {
      setIsCutOff(textElement.scrollWidth > textElement.clientWidth);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(textElement);
    return () => observer.disconnect();
  }, [text]);

  const Component = asChild ? Slot.Root : "span";

  return (
    <TooltipProvider>
      <Tooltip open={isCutOff && isTooltipOpen} onOpenChange={setIsTooltipOpen}>
        <TooltipTrigger asChild>
          <Component
            ref={textRef}
            data-slot="truncated-text"
            data-cut-off={isCutOff ? "" : undefined}
            tabIndex={isCutOff && !asChild ? 0 : undefined}
            className={cn(
              "block truncate",
              !asChild &&
                "focus-visible:ring-ring/55 focus-visible:ring-focus rounded-xs outline-none",
              className,
            )}
            {...props}
          >
            {asChild ? children : text}
          </Component>
        </TooltipTrigger>
        <TooltipContent>{text}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export { TruncatedText };
export type { TruncatedTextProps };
