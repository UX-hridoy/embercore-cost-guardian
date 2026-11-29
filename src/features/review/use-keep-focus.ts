"use client";

import { useEffect, type RefObject } from "react";

/**
 * A footer control that works: a button neither switched off nor busy (a
 * loading kit Button is `aria-disabled`, not `disabled`, so it keeps focus
 * while it works but is never a place to move focus to), or a link.
 */
const WORKING = 'button:not(:disabled):not([aria-disabled="true"]), a[href]';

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
  footer?.querySelector<HTMLElement>(WORKING)?.focus({ preventScroll: true });
  resetPanelScroll(footer);
}

/** Puts the panel that holds `element` back at the top: its header is always in view. */
export function resetPanelScroll(element: Element | null): void {
  const panel = element?.closest<HTMLElement>("[data-slot=sheet-content]");
  if (panel && panel.scrollTop !== 0) panel.scrollTop = 0;
}

/**
 * True when keyboard focus has been dropped: onto the page, the panel
 * itself, or a button switched off. A focused busy button (`aria-disabled`
 * while loading) is not lost: focus stays on what the person pressed until
 * that button is replaced or switched off.
 */
function focusLost(footer: HTMLElement): boolean {
  const active = document.activeElement;
  if (!active || active === document.body || active.getAttribute("role") === "dialog") return true;
  return footer.contains(active) && active.matches(":disabled");
}

/**
 * Keeps focus on a working button when the panel changes state under it.
 * The footer's buttons change with the state (a stop ends, a re-check
 * calls it off); when the focused button is replaced or turned off, the
 * browser drops focus onto the page. A pressed button that turns busy
 * keeps focus. Then
 * focus moves to the footer's first button that works, so a keyboard user
 * is never left on nothing.
 *
 * It checks after every change of the footer, not only when the phase
 * changes: a button can be replaced a moment after the phase changed (when
 * the reads that follow an action arrive), and a single check at the phase
 * change then came too early. That was the flaky "Retry snapshot" test
 * (Phase 6, flows F4). Focus anywhere else (the scrolling body, a section)
 * is left alone.
 */
export function useKeepFocus(footerRef: RefObject<HTMLElement | null>, phase: string): void {
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const footer = footerRef.current;
      resetPanelScroll(footer);
      if (footer && focusLost(footer)) focusFirstWorking(footer);
    });
    return () => cancelAnimationFrame(frame);
  }, [footerRef, phase]);

  useEffect(() => {
    const footer = footerRef.current;
    if (!footer) return;
    let frame = 0;
    const observer = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (focusLost(footer)) focusFirstWorking(footer);
      });
    });
    observer.observe(footer, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["disabled", "aria-disabled"],
    });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [footerRef]);
}
