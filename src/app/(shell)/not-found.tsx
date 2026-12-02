import type { Metadata } from "next";

import { PageNotFound } from "@/features/shell/fallback-pages";

export const metadata: Metadata = { title: "Page not found · Embercore" };

/**
 * A page inside the frame that calls `notFound()`, such as an unknown
 * `/not-in-prototype/<page>`. The `(shell)` layout already draws the
 * sidebar and header, so this draws only the message. Addresses that match
 * no route at all use `src/app/not-found.tsx`, which draws the frame itself.
 */
export default function ShellNotFound() {
  return <PageNotFound />;
}
