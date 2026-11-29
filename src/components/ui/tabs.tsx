"use client";

import { Tabs as TabsPrimitive } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/**
 * Tabs switch between views of the same thing, for example the findings
 * filter: All findings, Needs you, Watching, Done.
 *
 * Four parts, used together:
 *
 *   <Tabs defaultValue="all">
 *     <TabsList aria-label="Filter findings">
 *       <TabsTrigger value="all">All findings</TabsTrigger>
 *       <TabsTrigger value="needs-you">Needs you · 2</TabsTrigger>
 *     </TabsList>
 *     <TabsContent value="all">…</TabsContent>
 *     <TabsContent value="needs-you">…</TabsContent>
 *   </Tabs>
 *
 * Keyboard: Tab moves into the list, the arrow keys move between tabs,
 * Home and End jump to the first and last.
 *
 * Figma only has a horizontal list, so `orientation` is not offered.
 *
 * - `defaultValue`: the tab that is open at first.
 * - `value` and `onValueChange`: use these instead to control which tab is
 *   open from outside.
 */
function Tabs({
  className,
  ...props
}: Omit<ComponentProps<typeof TabsPrimitive.Root>, "orientation">) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      className={cn("flex flex-col gap-2", className)}
      {...props}
    />
  );
}

/**
 * The rounded container that holds the tabs: 36px high, the `muted`
 * surface with a soft border. It hugs its tabs: it is exactly as wide as
 * they are together.
 *
 * Each tab hugs its own label, with the same 12px on both sides. A longer
 * label makes a wider tab, so the space around every label is equal.
 * (The Figma kit drew four equal 98px tabs; the owner chose hugging tabs
 * on 2026-11-28 because "Needs you · 2" sat tighter than the others.)
 *
 * Figma draws the border inside the container, so the 4px padding is
 * written as 3px plus the 1px border.
 */
function TabsList({ className, ...props }: ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn(
        "border-border bg-muted inline-flex h-9 w-fit items-center rounded-full border p-0.75",
        className,
      )}
      {...props}
    />
  );
}

/**
 * One tab. The open tab is a filled indigo pill with the same inner rim as
 * the primary button; the others are plain text.
 *
 * A count belongs in the label itself ("Needs you · 2"). An `Icon` may be
 * placed before the text.
 *
 * States: active, keyboard focus (a 3px ring) and disabled (half opacity).
 * Figma defines no hover look for a tab, so none is drawn.
 *
 * - `value`: the name that links this tab to its `TabsContent`.
 * - `disabled`: the tab cannot be opened and is skipped by the arrow keys.
 */
function TabsTrigger({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "inline-flex h-7 shrink-0 items-center justify-center gap-2 rounded-full",
        "text-foreground border border-transparent px-2.75 text-sm font-medium whitespace-nowrap",
        "transition-[background-color,border-color,box-shadow,color] outline-none motion-reduce:transition-none",
        "focus-visible:border-ring focus-visible:ring-ring/55 focus-visible:ring-focus",
        "disabled:pointer-events-none disabled:opacity-50",
        "data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:inset-shadow-raised",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0",
        className,
      )}
      {...props}
    />
  );
}

/**
 * The view that belongs to one tab. Only the open tab's content is
 * rendered. Every `TabsTrigger` needs a matching `TabsContent`, because the
 * tab tells screen readers which panel it controls.
 *
 * - `value`: the same name as its `TabsTrigger`.
 */
function TabsContent({ className, ...props }: ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn(
        "flex-1 rounded-md outline-none",
        "focus-visible:ring-ring/55 focus-visible:ring-focus",
        className,
      )}
      {...props}
    />
  );
}

export { Tabs, TabsContent, TabsList, TabsTrigger };
