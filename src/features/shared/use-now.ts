"use client";

import { useEffect, useState } from "react";

import { useDataLayer } from "./data-layer";

/** How often "now" moves on screen. */
const TICK_MS = 1000;

/**
 * The current moment on the data layer's clock, updated once a second. Use
 * it for anything relative ("Checked 40 s ago", "Undo · 9:58") and format
 * the result with `format.ts`. Never call `Date.now()` in a screen.
 *
 * It reads the clock during its first render, so use it only in parts of
 * the page that render in the browser (inside `BrowserOnly`).
 */
export function useNow(): number {
  const { now } = useDataLayer();
  const [moment, setMoment] = useState(now);

  useEffect(() => {
    const timer = setInterval(() => setMoment(now()), TICK_MS);
    return () => clearInterval(timer);
  }, [now]);

  return moment;
}
