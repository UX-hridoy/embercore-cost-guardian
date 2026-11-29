import type { ReactNode } from "react";

import { ScrollArea } from "@/components/ui/scroll-area";

/** How many rows a zone list shows before it scrolls (Figma 01.11: "4 rows and scroll"). */
export const VISIBLE_ROWS = 4;

/**
 * The rows of a zone card's list. Up to 4 rows show in full; with more, the
 * rows scroll inside a 4-row frame (260px: three 65px rows and the last
 * 64px row) with the kit Scroll Area's bar, under a header that stays put.
 *
 * The Scroll Area gets no `label`: the list around it is a table to screen
 * readers, and each row is read as part of it (see `ResourceList`).
 */
export function ZoneListRows({ count, children }: { count: number; children: ReactNode }) {
  if (count <= VISIBLE_ROWS) return children;
  return <ScrollArea className="h-65">{children}</ScrollArea>;
}
