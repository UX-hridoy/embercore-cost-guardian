"use client";

import { useEffect, type RefObject } from "react";

/**
 * Moves focus to the footer's first button that works, without scrolling.
 *
 * The panel (the kit Sheet) is a fixed box that hides its overflow, but a
 * browser can still scroll such a box to bring a focused element into
 * view. A plain `focus()` while the panel's content changed height did
 * exactly that: the header slid out of the top and empty space opened
 * below the footer. So focus never scrolls (`preventScroll`), and the
 * panel is put back at the top in case anything else scrolled it.
 */
export function focusFirstWorking(footer: HTMLElement | null): void {
  footer
    ?.querySelector<HTMLElement>("button:not(:disabled), a[href]")
    ?.focus({ preventScroll: true });
  resetPanelScroll(footer);
}

/** Puts the panel that holds `element` back at the top: its header is always in view. */
export function resetPanelScroll(element: Element | null): void {
  const panel = element?.closest<HTMLElement>("[data-slot=sheet-content]");
  if (panel && panel.scrollTop !== 0) panel.scrollTop = 0;
}

/**
 * Keeps focus on a working button when the panel changes state under it.
 * The footer's buttons change with the state (a stop ends, a re-check
 * calls it off); when the focused button is replaced, the browser drops
 * focus onto the panel itself. Then focus moves to the footer's first
 * button that works, so a keyboard user is never left on nothing.
 */
export function useKeepFocus(footerRef: RefObject<HTMLElement | null>, phase: string): void {
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const footer = footerRef.current;
      resetPanelScroll(footer);
      const active = document.activeElement;
      if (!footer || footer.contains(active)) return;
      const lost = active === document.body || active?.getAttribute("role") === "dialog";
      if (lost) focusFirstWorking(footer);
    });
    return () => cancelAnimationFrame(frame);
  }, [footerRef, phase]);
}
