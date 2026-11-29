"use client";

import { useQuery } from "@tanstack/react-query";

import { useDataLayer } from "../data-layer";
import { REFRESH_MS } from "./query-client";
import { queryKeys } from "./query-keys";

/** One finding with the action it proposes. Pass `null` to wait until the id is known. */
export function useInsight(id: string | null) {
  const { api } = useDataLayer();
  return useQuery({
    queryKey: queryKeys.insights.detail(id ?? ""),
    queryFn: () => api.getInsight(id ?? ""),
    enabled: id !== null,
    refetchInterval: REFRESH_MS,
  });
}
