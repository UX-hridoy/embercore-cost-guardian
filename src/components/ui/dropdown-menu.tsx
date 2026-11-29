"use client";

import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui";
import {
  createContext,
  useContext,
  useId,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";

import { usePortalContainer } from "@/components/ui/portal-container";
import { cn } from "@/lib/utils";

/**
 * Tells the trigger whether its menu is open. While the menu is open the
 * library hides the rest of the page from screen readers and keeps focus
 * inside the menu; the trigger is part of that hidden page, so it leaves
 * the Tab order until the menu closes (the same fix as Select, decision
 * 28). Focus still returns to the trigger on close.
 */
const DropdownMenuOpenContext = createContext(false);

/**
 * A list of actions that opens under a button: the "More" menu, a table
 * row's menu, Snooze.
 *
 * - `open` and `onOpenChange` (or `defaultOpen`): whether the menu is
 *   showing. Rarely needed; it opens and closes by itself.
 *
 * Keyboard: Enter, Space or the down arrow opens it; the arrow keys, Home
 * and End move through it; typing jumps to an item that starts with those
 * letters; Enter chooses; Escape closes and returns focus to the trigger.
 */
function DropdownMenu({
  open,
  defaultOpen = false,
  onOpenChange,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.Root>) {
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const isOpen = open ?? ownOpen;

  return (
    <DropdownMenuOpenContext.Provider value={isOpen}>
      <DropdownMenuPrimitive.Root
        open={isOpen}
        onOpenChange={(next) => {
          setOwnOpen(next);
          onOpenChange?.(next);
        }}
        {...props}
      />
    </DropdownMenuOpenContext.Provider>
  );
}

/**
 * The control that opens the menu. Use `asChild` to put the behavior on a
 * `Button`. An icon-only trigger needs an `aria-label`; it also names the
 * menu for screen readers.
 */
function DropdownMenuTrigger(props: ComponentProps<typeof DropdownMenuPrimitive.Trigger>) {
  const isOpen = useContext(DropdownMenuOpenContext);

  return (
    <DropdownMenuPrimitive.Trigger
      data-slot="dropdown-menu-trigger"
      tabIndex={isOpen ? -1 : undefined}
      {...props}
    />
  );
}

/**
 * The opened menu, as drawn on board 06.1: the `popover` surface, a
 * `border` outline, 8px corners, the medium shadow and 4px of padding
 * around the items. The screens set its width (224px or 240px) with
 * `className`; without one it is as wide as its longest item.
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
function DropdownMenuContent({
  className,
  sideOffset = 6,
  align = "start",
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.Content>) {
  const container = usePortalContainer();

  return (
    <DropdownMenuPrimitive.Portal container={container}>
      <DropdownMenuPrimitive.Content
        data-slot="dropdown-menu-content"
        sideOffset={sideOffset}
        align={align}
        className={cn(
          "border-border bg-popover text-popover-foreground z-50 min-w-32 overflow-x-hidden overflow-y-auto rounded-md border p-1 shadow-md",
          "max-h-(--radix-dropdown-menu-content-available-height)",
          "data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out motion-reduce:animate-none",
          className,
        )}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  );
}

type DropdownMenuGroupProps = Omit<ComponentProps<typeof DropdownMenuPrimitive.Group>, "label"> & {
  /**
   * A heading shown above the group's items, for example "Hide until". It
   * also names the group for screen readers, which the arrow keys alone
   * would never reach.
   */
  label?: ReactNode;
};

/**
 * A set of items that belong together, with an optional heading in 14/20
 * semibold, padded like an item.
 */
function DropdownMenuGroup({ label, children, ...props }: DropdownMenuGroupProps) {
  const labelId = useId();

  return (
    <DropdownMenuPrimitive.Group
      data-slot="dropdown-menu-group"
      aria-labelledby={label ? labelId : undefined}
      {...props}
    >
      {label ? (
        <DropdownMenuPrimitive.Label
          id={labelId}
          data-slot="dropdown-menu-label"
          className="px-2 py-1.5 text-sm font-semibold"
        >
          {label}
        </DropdownMenuPrimitive.Label>
      ) : null}
      {children}
    </DropdownMenuPrimitive.Group>
  );
}

type DropdownMenuItemProps = ComponentProps<typeof DropdownMenuPrimitive.Item> & {
  /**
   * "destructive" colors the text and icon red, for an action that removes
   * or risks something ("Stop without snapshot…"). The wording and icon
   * carry the meaning too, never the color alone.
   */
  variant?: "default" | "destructive";
};

/**
 * One action in the menu: 32px high, 8px side padding, 6px corners, 14px
 * text. Put an `Icon` before the text for the icon layout; it is drawn in
 * the muted text color, 8px from the text.
 *
 * States:
 * - highlighted (hover or arrow keys): the `accent` fill
 * - disabled: half opacity, skipped by the keyboard
 *
 * - `onSelect`: runs when the item is chosen by click or Enter.
 * - `disabled`: this item cannot be chosen.
 */
function DropdownMenuItem({ className, variant = "default", ...props }: DropdownMenuItemProps) {
  return (
    <DropdownMenuPrimitive.Item
      data-slot="dropdown-menu-item"
      data-variant={variant}
      className={cn(
        "flex h-8 cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none select-none",
        "focus:bg-accent focus:text-accent-foreground [&_svg]:text-muted-foreground",
        "data-[variant=destructive]:text-destructive data-[variant=destructive]:[&_svg]:text-destructive",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

/** A 1px `border` line across the full width of the menu, between sets of items. */
function DropdownMenuSeparator({
  className,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.Separator>) {
  return (
    <DropdownMenuPrimitive.Separator
      data-slot="dropdown-menu-separator"
      className={cn("bg-border -mx-1 h-px", className)}
      {...props}
    />
  );
}

/**
 * A quiet note at the right end of an item, 12/16 at 60% of the text
 * color: the time a snooze ends ("Tue 08:00"), the time left to undo, or a
 * keyboard shortcut.
 */
function DropdownMenuShortcut({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      className={cn("text-popover-foreground/60 ml-auto text-xs", className)}
      {...props}
    />
  );
}

export {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
};
