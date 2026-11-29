"use client";

import { useQuery } from "@tanstack/react-query";

import type { ActivityFilter } from "@/api";

import { useDataLayer } from "../data-layer";
import { REFRESH_MS } from "./query-client";
import { queryKeys } from "./query-keys";

/** The activity log, newest first, filtered by kind, time and count. Refetched every 60 s. */
export function useActivity(filter: ActivityFilter = {}) {
  const { api } = useDataLayer();
  return useQuery({
    queryKey: queryKeys.activity.list(filter),
    queryFn: () => api.getActivity(filter),
    refetchInterval: REFRESH_MS,
  });
}
