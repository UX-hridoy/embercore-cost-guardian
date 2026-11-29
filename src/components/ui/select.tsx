"use client";

import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { Select as SelectPrimitive } from "radix-ui";
import { createContext, useContext, useState, type ComponentProps } from "react";

import { buttonVariants } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { usePortalContainer } from "@/components/ui/portal-container";
import { cn } from "@/lib/utils";

/**
 * Tells the trigger whether its list is open. While the list is open the
 * library hides the rest of the page from screen readers and keeps focus
 * inside the list; the trigger is part of that hidden page, so it is taken
 * out of the Tab order until the list closes. Without this, accessibility
 * checkers rightly report a focusable control inside a hidden region.
 */
const SelectOpenContext = createContext(false);

/**
 * A choice of one option from a list that opens under a button. Use it
 * when there are too many options to show side by side; for two or three,
 * a `ToggleGroup` keeps them all visible.
 *
 * - `value` and `onValueChange`: control the choice from outside. Or set
 *   `defaultValue` and let it keep its own state.
 * - `open` and `onOpenChange` (or `defaultOpen`): whether the list is
 *   showing. Rarely needed; the select opens and closes by itself.
 * - `disabled`: cannot be opened.
 *
 * Keyboard: Enter, Space or the arrow keys open the list; the arrow keys
 * move through it; typing jumps to an option that starts with those
 * letters; Enter chooses; Escape closes without changing anything.
 */
function Select({
  open,
  defaultOpen = false,
  onOpenChange,
  ...props
}: ComponentProps<typeof SelectPrimitive.Root>) {
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const isOpen = open ?? ownOpen;

  return (
    <SelectOpenContext.Provider value={isOpen}>
      <SelectPrimitive.Root
        data-slot="select"
        open={isOpen}
        onOpenChange={(next) => {
          setOwnOpen(next);
          onOpenChange?.(next);
        }}
        {...props}
      />
    </SelectOpenContext.Provider>
  );
}

/**
 * The chosen option's text inside the trigger.
 *
 * - `placeholder`: shown in the muted text color until something is chosen.
 */
function SelectValue(props: ComponentProps<typeof SelectPrimitive.Value>) {
  return <SelectPrimitive.Value data-slot="select-value" {...props} />;
}

/** How the trigger looks: a form field, or a button that opens a list. */
type SelectTriggerAppearance = "field" | "button";

/** How tall the trigger is: 36px by default, 32px for `sm`. */
type SelectTriggerSize = "default" | "sm";

/*
 * The form-field look, from the Figma Select. Figma draws the 1px outline
 * inside the shape, so the side padding is the Figma 12px minus 1px.
 */
const fieldClass = [
  "border-input bg-input/30 text-foreground flex w-fit items-center justify-between gap-2 rounded-md border px-2.75 text-sm whitespace-nowrap shadow-xs",
  "transition-[background-color,border-color,box-shadow] outline-none motion-reduce:transition-none",
  "hover:bg-input/50",
  "focus-visible:border-ring focus-visible:ring-ring/55 focus-visible:ring-focus",
  "disabled:pointer-events-none disabled:opacity-50",
];

const fieldHeightClass: Record<SelectTriggerSize, string> = {
  default: "h-9",
  sm: "h-8",
};

type SelectTriggerProps = ComponentProps<typeof SelectPrimitive.Trigger> & {
  /**
   * `"field"` (default): the form field, for settings and dialogs.
   * `"button"`: the outline Button's look, for a control in a page header
   * or toolbar, such as "Project: llm-research" on the dashboard.
   */
  appearance?: SelectTriggerAppearance;
  /** `"default"` is 36px high; `"sm"` is 32px, as in the table's rows-per-page control. */
  size?: SelectTriggerSize;
};

/**
 * The button that shows the current choice and opens the list.
 *
 * `appearance="field"` mirrors the Figma Select: 8px corners, a soft
 * `input` outline over a 30% `input` fill, 14px text and a muted 16px
 * chevron on the right.
 *
 * `appearance="button"` takes its classes from the outline `Button`
 * (`buttonVariants`), so the two can never drift apart: 10px corners,
 * medium weight, 16px sides (12px at `sm`, with 12px text), and a chevron
 * in the text color. This is the dashboard's project control (Figma
 * `28044:23245`) and the rows-per-page control (`28047:23760`).
 *
 * States, for both looks:
 * - empty: the placeholder in the muted text color
 * - filled: the chosen option in the main text color
 * - hover: the fill deepens to 50%
 * - focus: a 3px ring around it
 * - error (`aria-invalid`): a red outline; with focus, a red ring
 * - disabled: half opacity, cannot be opened
 *
 * Give it a name with a `Label` whose `htmlFor` is this trigger's `id`, or
 * `aria-label`. It hugs its content; set a width with `className`.
 */
function SelectTrigger({
  className,
  children,
  appearance = "field",
  size = "default",
  ...props
}: SelectTriggerProps) {
  const isOpen = useContext(SelectOpenContext);

  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-appearance={appearance}
      data-size={size}
      tabIndex={isOpen ? -1 : undefined}
      className={cn(
        appearance === "button"
          ? [buttonVariants({ variant: "outline", size }), "justify-between"]
          : [fieldClass, fieldHeightClass[size]],
        "data-[placeholder]:text-muted-foreground",
        "aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/40",
        "*:data-[slot=select-value]:truncate",
        className,
      )}
      {...props}
    >
      {children}
      {/* Muted in a field; in the text color on a button, as Figma draws them. */}
      <SelectPrimitive.Icon asChild>
        <Icon
          icon={ChevronDown}
          className={cn("pointer-events-none", appearance === "field" && "text-muted-foreground")}
        />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

/**
 * The opened list. Figma has no drawing of it, so it uses the look of the
 * menus on board 06.1: the `popover` surface, a `border` outline, 8px
 * corners, the medium shadow and 4px of padding around the options.
 *
 * It opens under the trigger, 4px away, at least as wide as the trigger,
 * and flips above when there is no room. It fades in and out quickly; the
 * fade is skipped for people who ask their system for reduced motion.
 *
 * - `sideOffset`: distance from the trigger, in pixels. 4 by default.
 * - `align`: "start" (default), "center" or "end" of the trigger.
 */
function SelectContent({
  className,
  children,
  sideOffset = 4,
  align = "start",
  ...props
}: Omit<ComponentProps<typeof SelectPrimitive.Content>, "position">) {
  const container = usePortalContainer();

  return (
    <SelectPrimitive.Portal container={container}>
      <SelectPrimitive.Content
        data-slot="select-content"
        position="popper"
        sideOffset={sideOffset}
        align={align}
        className={cn(
          "border-border bg-popover text-popover-foreground relative z-50 overflow-x-hidden overflow-y-auto rounded-md border shadow-md",
          "max-h-(--radix-select-content-available-height) min-w-(--radix-select-trigger-width)",
          "data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out motion-reduce:animate-none",
          className,
        )}
        {...props}
      >
        <SelectPrimitive.ScrollUpButton
          data-slot="select-scroll-up-button"
          className="text-muted-foreground flex cursor-default items-center justify-center py-1"
        >
          <Icon icon={ChevronUp} />
        </SelectPrimitive.ScrollUpButton>
        <SelectPrimitive.Viewport className="p-1">{children}</SelectPrimitive.Viewport>
        <SelectPrimitive.ScrollDownButton
          data-slot="select-scroll-down-button"
          className="text-muted-foreground flex cursor-default items-center justify-center py-1"
        >
          <Icon icon={ChevronDown} />
        </SelectPrimitive.ScrollDownButton>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}

/**
 * One option in the list, sized like a menu item on board 06.1: 32px high,
 * 8px side padding, 6px corners, 14px text.
 *
 * States:
 * - highlighted (hover or arrow keys): the `accent` fill
 * - chosen: a tick on the right, so the choice is not shown by color alone
 * - disabled: half opacity, skipped by the keyboard
 *
 * - `value`: what the select reports when this option is chosen.
 * - `disabled`: this option cannot be chosen.
 */
function SelectItem({
  className,
  children,
  ...props
}: ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        "relative flex h-8 w-full cursor-default items-center rounded-sm py-1.5 pr-8 pl-2 text-sm outline-none select-none",
        "focus:bg-accent focus:text-accent-foreground",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
        className,
      )}
      {...props}
    >
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator
        data-slot="select-item-indicator"
        className="absolute right-2 flex items-center justify-center"
      >
        <Icon icon={Check} />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  );
}

export { Select, SelectContent, SelectItem, SelectTrigger, SelectValue };
