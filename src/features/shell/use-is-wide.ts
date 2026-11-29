"use client";

import { useSyncExternalStore } from "react";

/** The width from which the sidebar shows on its own: Tailwind's `xl`, 1280px. */
const WIDE_QUERY = "(min-width: 80rem)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(WIDE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * True when the window is at least 1280px wide. The server assumes wide;
 * React corrects it right after the first paint in the browser.
 */
export function useIsWide(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(WIDE_QUERY).matches,
    () => true,
  );
}
