"use client";

import { useSearchParams } from "next/navigation";
import { useCallback } from "react";

/**
 * The review panel opens over the dashboard as a URL parameter,
 * `?finding=ins_19c` (decision 69), so it can be linked to and the back
 * button closes it. The panel itself is built in card 5c.
 */
export const FINDING_PARAM = "finding";

/** The address that opens a finding's review, keeping the rest of the query (`?scenario=`). */
export function reviewHref(current: URLSearchParams, insightId: string): string {
  const next = new URLSearchParams(current);
  next.set(FINDING_PARAM, insightId);
  return `?${next.toString()}`;
}

/** `reviewHref` for the current address. Use inside a `<Suspense>` boundary. */
export function useReviewHref(): (insightId: string) => string {
  const searchParams = useSearchParams();
  return useCallback(
    (insightId: string) => reviewHref(new URLSearchParams(searchParams.toString()), insightId),
    [searchParams],
  );
}
