"use client";

import { Dialog as DialogPrimitive } from "radix-ui";
import { createContext, useContext, useRef, useState, type ComponentProps } from "react";

import { PortalContainerProvider } from "@/components/ui/portal-container";
import { cn } from "@/lib/utils";

/**
 * Tells the trigger whether its dialog is open. While a dialog is open the
 * library hides the rest of the page from screen readers and keeps focus
 * inside the dialog; the trigger is part of that hidden page, so it leaves
 * the Tab order until the dialog closes (the same fix as Select, decision
 * 28). Focus still returns to the trigger on close.
 */
const DialogOpenContext = createContext(false);

/**
 * A small window over the page that must be answered before going on:
 * "Protect a resource", "Dismiss with a reason", a confirmation.
 *
 * - `open` and `onOpenChange`: control it from outside, for example when a
 *   menu item opens it. Or use a `DialogTrigger` and let it keep its own
 *   state (`defaultOpen` sets the starting state).
 *
 * Behavior: focus moves into the dialog when it opens, Tab stays inside
 * it, Escape or a click on the dimmed page closes it, and focus goes back
 * to whatever opened it.
 */
function Dialog({
  open,
  defaultOpen = false,
  onOpenChange,
  ...props
}: ComponentProps<typeof DialogPrimitive.Root>) {
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const isOpen = open ?? ownOpen;

  return (
    <DialogOpenContext.Provider value={isOpen}>
      <DialogPrimitive.Root
        open={isOpen}
        onOpenChange={(next) => {
          setOwnOpen(next);
          onOpenChange?.(next);
        }}
        {...props}
      />
    </DialogOpenContext.Provider>
  );
}

/**
 * The control that opens the dialog. Use `asChild` to put the behavior on
 * a `Button` instead of an extra `<button>`.
 */
function DialogTrigger(props: ComponentProps<typeof DialogPrimitive.Trigger>) {
  const isOpen = useContext(DialogOpenContext);

  return (
    <DialogPrimitive.Trigger
      data-slot="dialog-trigger"
      tabIndex={isOpen ? -1 : undefined}
      {...props}
    />
  );
}

/**
 * Closes the dialog when clicked. Wrap the Cancel button in it with
 * `asChild`.
 */
function DialogClose(props: ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

/**
 * The dimmed layer between the page and a dialog or sheet. Figma: the page
 * color at 80% with the small backdrop blur (8px), as on every review
 * panel screen and under the Confirm Dialog on 02.17.
 */
function DialogOverlay({ className, ...props }: ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(
        "bg-scrim/80 fixed inset-0 z-50 backdrop-blur-sm",
        "data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out motion-reduce:animate-none",
        className,
      )}
      {...props}
    />
  );
}

type DialogFocusHandlers = Pick<
  ComponentProps<typeof DialogPrimitive.Content>,
  "onOpenAutoFocus" | "onCloseAutoFocus"
>;

/**
 * Sends keyboard focus back to whatever opened a dialog or sheet.
 *
 * The library does this by itself only for its own trigger button. A dialog
 * opened from outside (`open` set by a table row's button or a menu item)
 * would drop focus to the top of the page on close, and a keyboard user
 * would lose their place. So the element that had focus is remembered as
 * the dialog opens and focused again as it closes, if it is still on the
 * page.
 *
 * The caller's own handlers run too. One that calls `preventDefault()` on
 * close has taken charge of focus, and is left alone.
 */
function useReturnFocus({
  onOpenAutoFocus,
  onCloseAutoFocus,
}: DialogFocusHandlers): Required<DialogFocusHandlers> {
  const openerRef = useRef<HTMLElement | null>(null);

  return {
    onOpenAutoFocus: (event) => {
      openerRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      onOpenAutoFocus?.(event);
    },
    onCloseAutoFocus: (event) => {
      onCloseAutoFocus?.(event);
      const opener = openerRef.current;
      openerRef.current = null;
      if (!event.defaultPrevented && opener?.isConnected) {
        event.preventDefault();
        opener.focus();
      }
    },
  };
}

/**
 * The dialog surface, as drawn on board 06.1: 460px wide, 16px corners,
 * the `popover` fill, a soft `border` outline, the overlay shadow, 24px of
 * padding and 20px between header, body and actions. It sits in the middle
 * of the window over the dimmed page, shrinks on a narrow window and
 * scrolls if its content is taller than the window.
 *
 * Every dialog needs a `DialogTitle` inside, and a `DialogDescription`
 * when the design has a second line; screen readers announce both. The
 * designs have no corner close button: closing is Cancel, Escape or a
 * click outside.
 *
 * Menus, popovers, select lists and tooltips opened inside it go to the
 * end of the page, as without a portal container. The dialog is centered
 * with a `transform` and scrolls, which would clip them if they were
 * placed inside it, and an outer container (such as a Sheet behind it) is
 * hidden from screen readers while the dialog is open. No dialog in the
 * designs holds one.
 *
 * It fades in and out quickly; the fade is skipped for people who ask
 * their system for reduced motion.
 */
function DialogContent({
  className,
  children,
  onOpenAutoFocus,
  onCloseAutoFocus,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content>) {
  const focusHandlers = useReturnFocus({ onOpenAutoFocus, onCloseAutoFocus });

  return (
    <DialogPrimitive.Portal>
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          "border-border bg-popover text-popover-foreground shadow-overlay fixed top-1/2 left-1/2 z-50 flex w-115 -translate-x-1/2 -translate-y-1/2 flex-col gap-5 rounded-xl border p-6 outline-none",
          "max-h-[calc(100%-2rem)] max-w-[calc(100%-2rem)] overflow-y-auto",
          "data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out motion-reduce:animate-none",
          className,
        )}
        {...props}
        {...focusHandlers}
      >
        <PortalContainerProvider container={null}>{children}</PortalContainerProvider>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

/** The title and description, stacked 4px apart. */
function DialogHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div data-slot="dialog-header" className={cn("flex flex-col gap-1", className)} {...props} />
  );
}

/**
 * The dialog's name, in the 18/24 title style. Required: it is what a
 * screen reader announces when the dialog opens. If a design shows no
 * title, keep it and add `className="sr-only"`. Its color comes from the
 * dialog surface.
 */
function DialogTitle({ className, ...props }: ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("text-title-md", className)}
      {...props}
    />
  );
}

/** The line under the title, 14/20 in the muted text color. Announced with the title. */
function DialogDescription({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  );
}

/**
 * The row of buttons at the bottom: right-aligned, 8px apart, the main
 * action last. On a narrow window they stack with the main action on top.
 */
function DialogFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogTitle,
  DialogTrigger,
  useReturnFocus,
};
