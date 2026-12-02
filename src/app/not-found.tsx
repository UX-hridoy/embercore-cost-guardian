import type { Metadata } from "next";

import { AppShell } from "@/features/shell/app-shell";
import { PageNotFound } from "@/features/shell/fallback-pages";

export const metadata: Metadata = { title: "Page not found · Embercore" };

/**
 * Any address that matches no route at all. It sits outside the `(shell)`
 * group, so it draws the app's frame itself: the sidebar stays, and the
 * person can move on from here. A page inside the frame that calls
 * `notFound()` uses `(shell)/not-found.tsx` instead, so the frame is
 * never drawn twice.
 */
export default function NotFound() {
  return (
    <AppShell>
      <PageNotFound />
    </AppShell>
  );
}
