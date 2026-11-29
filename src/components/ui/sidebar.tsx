import { Slot } from "radix-ui";
import { useId, type ComponentProps, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * The app's fixed left column, as drawn on every screen (01.1): 256px
 * wide on the `sidebar` fill, 8px of padding, its sections 8px apart.
 * From the top it holds a `SidebarHeader`, optional `SidebarActions`, the
 * `SidebarNav` and a `SidebarFooter`.
 *
 * It is a complementary landmark (`aside`), so the brand, the actions and
 * the account row sit inside a landmark too, not only the links in the
 * `SidebarNav`. Screen readers announce it by its name, "Sidebar" unless
 * you pass another `aria-label`. Place it beside `main`, never inside it.
 *
 * It fills the height it is given and never collapses: the screens show
 * no collapsed state. Place it beside the page; it does not position
 * itself.
 */
function Sidebar({
  className,
  "aria-label": ariaLabel = "Sidebar",
  ...props
}: ComponentProps<"aside"> & {
  /** The landmark's name for screen readers. Defaults to "Sidebar". */
  "aria-label"?: string;
}) {
  return (
    <aside
      data-slot="sidebar"
      aria-label={ariaLabel}
      className={cn(
        "bg-sidebar text-sidebar-foreground flex h-full w-64 shrink-0 flex-col gap-2 p-2",
        className,
      )}
      {...props}
    />
  );
}

/** The brand row at the top: 48px high, the logo mark and the name 8px apart. */
function SidebarHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-header"
      className={cn("flex items-center gap-2 px-3.5 py-3 text-base font-semibold", className)}
      {...props}
    />
  );
}

/** A row of buttons under the brand, 4px apart. A child with `flex-1` takes the spare width. */
function SidebarActions({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-actions"
      className={cn("flex items-center gap-1 px-2", className)}
      {...props}
    />
  );
}

/**
 * The navigation landmark: the part of the sidebar that holds the groups
 * of links. Screen readers list it by name, so `aria-label` is required
 * (for example "Main"). It takes the height left over and scrolls if the
 * groups do not fit.
 */
function SidebarNav({
  className,
  ...props
}: ComponentProps<"nav"> & {
  /** The landmark's name for screen readers, for example "Main". */
  "aria-label": string;
}) {
  return (
    <nav
      data-slot="sidebar-nav"
      className={cn("flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto", className)}
      {...props}
    />
  );
}

type SidebarGroupProps = Omit<ComponentProps<"div">, "children"> & {
  /**
   * The small heading above the group, for example "Account". It also
   * names the list for screen readers. Leave it out for a group that
   * needs no heading.
   */
  label?: string;
  /** The group's `SidebarMenuItem`s. */
  children: ReactNode;
};

/**
 * One group of links: 8px of padding, items 4px apart, and an optional
 * 32px heading in 12px medium text. The items are a real list (`ul`).
 * Add `className="mt-auto"` to push a group to the bottom of the nav.
 */
function SidebarGroup({ className, label, children, ...props }: SidebarGroupProps) {
  const labelId = useId();

  return (
    <div data-slot="sidebar-group" className={cn("flex flex-col gap-1 p-2", className)} {...props}>
      {label ? (
        <div
          id={labelId}
          data-slot="sidebar-group-label"
          className="flex h-8 shrink-0 items-center px-2 text-xs font-medium"
        >
          {label}
        </div>
      ) : null}
      <ul
        data-slot="sidebar-menu"
        aria-labelledby={label ? labelId : undefined}
        className="flex flex-col gap-1"
      >
        {children}
      </ul>
    </div>
  );
}

/** One entry in a group's list. Holds a single `SidebarMenuButton`. */
function SidebarMenuItem(props: ComponentProps<"li">) {
  return <li data-slot="sidebar-menu-item" {...props} />;
}

type SidebarMenuButtonProps = ComponentProps<"a"> & {
  /**
   * Put the look on your own link instead of a plain `<a>`, for example
   * `next/link`: `<SidebarMenuButton asChild><Link href="/">…</Link></SidebarMenuButton>`.
   */
  asChild?: boolean;
};

/**
 * A navigation link: 32px high, 8px corners, a 16px icon and a 14px
 * label 8px apart. Put an `Icon` first and the label in a `<span>`; a
 * label too long for the sidebar is cut off with an ellipsis.
 *
 * States:
 * - hover: the `sidebar-accent` fill
 * - focus: the 3px kit focus ring
 * - current page: set `aria-current="page"` on the link. The fill and the
 *   medium weight are drawn from that attribute, so what a screen reader
 *   announces and what the eye sees cannot drift apart.
 */
function SidebarMenuButton({ className, asChild = false, ...props }: SidebarMenuButtonProps) {
  const Comp = asChild ? Slot.Root : "a";

  return (
    <Comp
      data-slot="sidebar-menu-button"
      className={cn(
        "text-sidebar-foreground flex h-8 w-full items-center gap-2 rounded-md p-2 text-sm outline-none",
        "transition-[background-color,box-shadow,color] motion-reduce:transition-none",
        "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
        "focus-visible:ring-sidebar-ring/55 focus-visible:ring-focus",
        "aria-[current=page]:bg-sidebar-accent aria-[current=page]:text-sidebar-accent-foreground aria-[current=page]:font-medium",
        "[&>span]:truncate [&>svg]:pointer-events-none",
        className,
      )}
      {...props}
    />
  );
}

/** The bottom row, for the signed-in account: 52px high with a 32px avatar, 8px gaps. */
function SidebarFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-footer"
      className={cn("flex items-center gap-2 px-4 py-2", className)}
      {...props}
    />
  );
}

export {
  Sidebar,
  SidebarActions,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarNav,
};
