"use client";

import { useQueries } from "@tanstack/react-query";

import { useDataLayer } from "../data-layer";
import { queryKeys } from "./query-keys";

/**
 * Several actions at once, one query each: for example the completed stops
 * on one page of the Done tab, to tell "Stopped" (a person approved) from
 * "Automatic". A finished action does not change, so these are not polled.
 */
export function useActions(ids: readonly string[]) {
  const { api } = useDataLayer();
  return useQueries({
    queries: ids.map((id) => ({
      queryKey: queryKeys.actions.detail(id),
      queryFn: () => api.getAction(id),
    })),
  });
}
