"use client";

import { X } from "lucide-react";
import { Dialog as SheetPrimitive } from "radix-ui";
import { useCallback, useRef, useState, type ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogOverlay,
  DialogTrigger,
  useReturnFocus,
} from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";
import { PortalContainerProvider } from "@/components/ui/portal-container";
import { cn } from "@/lib/utils";

/**
 * A panel that slides over the right side of the page while the page stays
 * visible, dimmed, behind it: the review panel. It is a dialog in every
 * way but its shape, so it shares the Dialog's behavior and dimmed layer.
 *
 * - `open` and `onOpenChange`: control it from outside, for example when a
 *   table row opens it. Or use a `SheetTrigger`.
 *
 * Behavior: focus moves into the panel when it opens, Tab stays inside it,
 * Escape, the close button or a click on the dimmed page closes it, and
 * focus goes back to whatever opened it.
 */
function Sheet(props: ComponentProps<typeof Dialog>) {
  return <Dialog {...props} />;
}

/** The control that opens the panel. Use `asChild` to put it on a `Button`. */
function SheetTrigger(props: ComponentProps<typeof DialogTrigger>) {
  return <DialogTrigger data-slot="sheet-trigger" {...props} />;
}

/** Closes the panel when clicked. Wrap the Cancel button in it with `asChild`. */
function SheetClose(props: ComponentProps<typeof DialogClose>) {
  return <DialogClose data-slot="sheet-close" {...props} />;
}

type SheetContentProps = ComponentProps<typeof SheetPrimitive.Content> & {
  /**
   * Where keyboard focus starts when the panel opens: `"first"` (default)
   * is the first control inside it, `"close"` is its close button.
   */
  initialFocus?: "first" | "close";
};

/**
 * The panel surface, as drawn on the review panel screens (02.1): 560px
 * wide, floating 12px inside the top, right and bottom of the window, 16px
 * corners, the plain `card` fill (the owner removed its glow on
 * 2026-12-03, as on the page cards), a `border` outline and the overlay shadow. Header, body and footer stack inside it;
 * only the body scrolls.
 *
 * The close button is the 32px outline icon button in the top right
 * corner, 24px from both edges, named "Close" for screen readers.
 *
 * Every sheet needs a `SheetTitle` inside (in a `SheetHeader`), and a
 * `SheetDescription` when the design has one.
 *
 * Where focus starts when it opens is set with `initialFocus`: the first
 * control inside (the default), or the close button, as the review panel
 * asks (02.1), so a reflex Enter never runs the primary action.
 *
 * Menus, popovers, select lists and tooltips opened inside it are placed
 * inside the panel, not at the end of the page, so they stay within the
 * panel's dialog for screen readers. The panel sets no `transform` once
 * it has slid in, so they are not clipped by its rounded corners.
 *
 * It slides in 16px from the right while fading in, and leaves the same
 * way; both are skipped for people who ask their system for reduced motion.
 */
function SheetContent({
  className,
  children,
  initialFocus = "first",
  onOpenAutoFocus,
  onCloseAutoFocus,
  ref,
  ...props
}: SheetContentProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [panel, setPanel] = useState<HTMLDivElement | null>(null);

  /** Keeps the panel element for the portal container and passes it on to the caller's ref. */
  const panelRef = useCallback(
    (node: HTMLDivElement | null) => {
      setPanel(node);
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  /**
   * The caller's own handler runs first. If it has not taken charge of
   * focus (with `preventDefault()`), `initialFocus="close"` moves focus to
   * the close button instead of the first control.
   */
  const handleOpenAutoFocus = (event: Event) => {
    onOpenAutoFocus?.(event);
    if (event.defaultPrevented || initialFocus !== "close") return;
    const closeButton = closeButtonRef.current;
    if (!closeButton) return;
    event.preventDefault();
    closeButton.focus();
  };

  const focusHandlers = useReturnFocus({
    onOpenAutoFocus: handleOpenAutoFocus,
    onCloseAutoFocus,
  });

  return (
    <SheetPrimitive.Portal>
      <DialogOverlay data-slot="sheet-overlay" />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        className={cn(
          "border-border bg-card text-card-foreground shadow-overlay fixed top-3 right-3 bottom-3 z-50 flex w-140 max-w-[calc(100%-1.5rem)] flex-col overflow-hidden rounded-xl border outline-none",
          "data-[state=open]:animate-sheet-in data-[state=closed]:animate-sheet-out motion-reduce:animate-none",
          className,
        )}
        {...props}
        {...focusHandlers}
        ref={panelRef}
      >
        <PortalContainerProvider container={panel}>{children}</PortalContainerProvider>
        <SheetPrimitive.Close asChild>
          <Button
            ref={closeButtonRef}
            variant="outline"
            size="icon"
            aria-label="Close"
            className="absolute top-6 right-6 size-8"
          >
            <Icon icon={X} />
          </Button>
        </SheetPrimitive.Close>
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  );
}

/**
 * The top of the panel: 24px of padding, its children 12px apart. The
 * right side keeps 16px clear of the close button.
 */
function SheetHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("flex flex-col gap-3 p-6 pr-18", className)}
      {...props}
    />
  );
}

/**
 * The panel's name, in the 22/28 headline style. Required: it is what a
 * screen reader announces when the panel opens. If a design shows no
 * title, keep it and add `className="sr-only"`. Its color comes from the
 * panel surface.
 */
function SheetTitle({ className, ...props }: ComponentProps<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn("text-title-lg", className)}
      {...props}
    />
  );
}

/** The paragraph under the headline, 14/20 in the muted text color. Announced with the title. */
function SheetDescription({
  className,
  ...props
}: ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  );
}

/**
 * The middle of the panel. It takes the height left between header and
 * footer and scrolls when its content is taller. It has no padding of its
 * own: the sections placed inside bring theirs.
 *
 * When it scrolls and holds nothing focusable, give it `tabIndex={0}` and
 * an `aria-label` so keyboard users can reach and scroll it; it then shows
 * the kit focus ring, drawn inside its edge.
 */
function SheetBody({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-body"
      className={cn(
        "min-h-0 flex-1 overflow-y-auto outline-none",
        "focus-visible:ring-ring/55 focus-visible:ring-focus focus-visible:ring-inset",
        className,
      )}
      {...props}
    />
  );
}

/**
 * The bottom of the panel, always in view: a `border` line on top, 20px
 * above its content, 24px at the sides and below, children 16px apart.
 */
function SheetFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn("border-border flex flex-col gap-4 border-t px-6 pt-5 pb-6", className)}
      {...props}
    />
  );
}

export {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
};
