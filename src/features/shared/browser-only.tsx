"use client";

import { use, type ReactNode } from "react";
import { browser } from "react-dom";

/**
 * Renders its children in the browser only. During the build's prerender
 * it suspends, so the nearest `<Suspense>` fallback (a loading skeleton)
 * becomes the page's first HTML; in the browser it renders at once.
 *
 * Why: the mock backend and its demo clock live in the browser tab
 * (decision 66), and with Cache Components a client component that reads
 * the time during prerender is an error. Everything that shows data sits
 * inside one of these, under a `<Suspense>` with its skeleton.
 */
export function BrowserOnly({ children }: { children: ReactNode }) {
  use(browser("Cost Guardian data comes from the browser tab's data layer."));
  return children;
}
