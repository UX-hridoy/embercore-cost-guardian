"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

import { FINDING_PARAM } from "../dashboard/review-link";

/**
 * The finding the review panel shows, from the address (`?finding=ins_19c`,
 * decision 69), and the ways to change it. Opening adds the parameter with
 * a new history entry, so the browser's back button closes the panel.
 * Closing replaces the entry with the same address without it, so the
 * panel cannot come back by going back.
 *
 * Use inside a `<Suspense>` boundary (it reads the search parameters).
 */
export function useReviewParam() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const findingId = searchParams.get(FINDING_PARAM);

  const hrefWith = useCallback(
    (id: string | null) => {
      const next = new URLSearchParams(searchParams.toString());
      if (id) next.set(FINDING_PARAM, id);
      else next.delete(FINDING_PARAM);
      const query = next.toString();
      return query ? `${pathname}?${query}` : pathname;
    },
    [pathname, searchParams],
  );

  const close = useCallback(
    () => router.replace(hrefWith(null), { scroll: false }),
    [router, hrefWith],
  );
  const open = useCallback(
    (id: string) => router.push(hrefWith(id), { scroll: false }),
    [router, hrefWith],
  );

  return { findingId, open, close };
}
