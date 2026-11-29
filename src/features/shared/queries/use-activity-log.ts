"use client";

import { useInfiniteQuery } from "@tanstack/react-query";

import type { ActivityEvent, ActivityFilter } from "@/api";

import { useDataLayer } from "../data-layer";
import { REFRESH_MS } from "./query-client";
import { queryKeys } from "./query-keys";

/** Rows per "Load older" (05.1's annotation: 20 per load). */
export const ACTIVITY_PAGE_SIZE = 20;

/** One page of the log, and whether there are older rows. */
export type ActivityPage = { events: ActivityEvent[]; hasOlder: boolean };

/**
 * The Activity page's log, newest first, 20 rows at a time. "Load older"
 * (`fetchNextPage`) asks for the rows after the last one shown (`before`),
 * so rows that arrive on top meanwhile never shift a page. Each page asks
 * for one row more than it shows, to know whether there is anything older.
 * Every loaded page is read again every 60 s.
 */
export function useActivityLog(filter: Omit<ActivityFilter, "before" | "limit">) {
  const { api } = useDataLayer();
  return useInfiniteQuery({
    queryKey: queryKeys.activity.log(filter),
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam }): Promise<ActivityPage> => {
      const events = await api.getActivity({
        ...filter,
        limit: ACTIVITY_PAGE_SIZE + 1,
        ...(pageParam ? { before: pageParam } : {}),
      });
      return {
        events: events.slice(0, ACTIVITY_PAGE_SIZE),
        hasOlder: events.length > ACTIVITY_PAGE_SIZE,
      };
    },
    getNextPageParam: (last) => (last.hasOlder ? (last.events.at(-1)?.id ?? null) : null),
    refetchInterval: REFRESH_MS,
  });
}
