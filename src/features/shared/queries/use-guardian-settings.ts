"use client";

import { useQuery } from "@tanstack/react-query";

import { useDataLayer } from "../data-layer";
import { REFRESH_MS } from "./query-client";
import { queryKeys } from "./query-keys";

/** Guardian's settings: paused or not, the idle rule, autonomy, protected resources. */
export function useGuardianSettings() {
  const { api } = useDataLayer();
  return useQuery({
    queryKey: queryKeys.settings(),
    queryFn: () => api.getGuardianSettings(),
    refetchInterval: REFRESH_MS,
  });
}
