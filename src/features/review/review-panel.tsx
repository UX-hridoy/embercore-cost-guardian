"use client";

import { useEffect, useState, type FocusEvent } from "react";

import { Sheet, SheetContent } from "@/components/ui/sheet";

import { useActionWatch } from "./action-watch";
import { ReviewContent } from "./review-content";
import { useReviewParam } from "./use-review-param";

/**
 * The review panel (Figma 02.1 to 02.13): the kit Sheet over the page,
 * opened by `?finding=<id>` in the address (decision 69). Every Review
 * button, row menu and "Review & fix" sets the parameter; Escape, the
 * close button, a click on the dimmed page or the browser's back button
 * remove it, and focus goes back to whatever opened the panel (decision
 * 55). Focus starts on the close button, so a stop is never set off by an
 * accidental Enter (Accessibility annotation on 02.1).
 *
 * Mount it once per page, inside a `<Suspense>` boundary.
 */
export function ReviewPanel() {
  const { findingId, close } = useReviewParam();
  const watch = useActionWatch();
  // The last finding shown stays drawn while the panel slides out.
  const [shownId, setShownId] = useState(findingId);
  if (findingId !== null && findingId !== shownId) setShownId(findingId);

  useEffect(() => {
    watch.setOpenFinding(findingId);
  }, [findingId, watch]);

  return (
    <Sheet open={findingId !== null} onOpenChange={(open) => (open ? undefined : close())}>
      {shownId ? (
        <SheetContent onOpenAutoFocus={focusCloseButton}>
          <ReviewContent key={shownId} findingId={shownId} onClose={close} />
        </SheetContent>
      ) : null}
    </Sheet>
  );
}

/** Puts focus on the panel's close button instead of the first control inside. */
function focusCloseButton(event: Event | FocusEvent) {
  const panel = event.currentTarget;
  if (!(panel instanceof HTMLElement)) return;
  const closeButton = panel.querySelector<HTMLElement>('button[aria-label="Close"]');
  if (!closeButton) return;
  event.preventDefault();
  closeButton.focus();
}
