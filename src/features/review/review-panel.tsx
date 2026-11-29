"use client";

import { useEffect, useRef, useState } from "react";

import { Sheet, SheetContent } from "@/components/ui/sheet";

import { useActionWatch } from "./action-watch";
import { useInsight } from "../shared/queries/use-insight";
import { focusHomeHeading, focusHomeOf, focusHomesFor } from "./focus-home";
import { PanelContent } from "./panel-content";
import { useReviewParam } from "./use-review-param";

/**
 * The review panel (Figma 02.1 to 02.13): the kit Sheet over the page,
 * opened by `?finding=<id>` in the address (decision 69). Every Review
 * button, row menu and "Review & fix" sets the parameter; Escape, the
 * close button, a click on the dimmed page or the browser's back button
 * remove it, and focus goes back to whatever opened the panel (decision
 * 55). When the opener has left the page, or there was none (a deep link),
 * focus goes to the heading of its section, or of the section the finding
 * belongs to. Focus starts on the close button (`initialFocus="close"`),
 * so a stop is never set off by an accidental Enter (02.1 annotation).
 *
 * Mount it once per page, inside a `<Suspense>` boundary.
 */
export function ReviewPanel() {
  const { findingId, close } = useReviewParam();
  const watch = useActionWatch();
  // The last finding shown stays drawn while the panel slides out.
  const [shownId, setShownId] = useState(findingId);
  // What opened the panel, and the section it sits in, for when it is gone at close.
  const opener = useRef<{ element: HTMLElement | null; home: string | null }>({
    element: null,
    home: null,
  });
  if (findingId !== null && findingId !== shownId) setShownId(findingId);
  // The finding's type (shared cache with the panel), for where focus goes without an opener.
  const detail = useInsight(shownId);

  useEffect(() => {
    watch.setOpenFinding(findingId);
  }, [findingId, watch]);

  return (
    <Sheet open={findingId !== null} onOpenChange={(open) => (open ? undefined : close())}>
      {shownId ? (
        <SheetContent
          initialFocus="close"
          onOpenAutoFocus={() => {
            // Recorded before the kit moves focus to the close button.
            const active = document.activeElement;
            const element =
              active instanceof HTMLElement && active !== document.body ? active : null;
            opener.current = { element, home: focusHomeOf(element) };
          }}
          onCloseAutoFocus={(event) => {
            // The kit returns focus to the opener while it is on the page. When it is
            // gone, or there was none (a deep link, a reload), focus goes to the heading
            // of the section the opener was in, or the finding belongs to.
            const { element, home } = opener.current;
            if (element?.isConnected) return;
            const homes = home ? [home] : focusHomesFor(detail.data?.insight.type);
            if (homes.some((name) => focusHomeHeading(name))) event.preventDefault();
          }}
        >
          <PanelContent key={shownId} findingId={shownId} onClose={close} />
        </SheetContent>
      ) : null}
    </Sheet>
  );
}
