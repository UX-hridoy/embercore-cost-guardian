"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { UpdateGuardianSettingsRequest } from "@/api";

import { useDataLayer } from "../data-layer";
import { queryKeys } from "./query-keys";

/**
 * Changes Guardian's settings: pause or resume, or the idle rule. After a
 * change, everything it touches is read again: the settings, the header's
 * status, and the findings (resuming releases the findings held while
 * paused).
 */
export function useUpdateGuardianSettings() {
  const { api } = useDataLayer();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (change: UpdateGuardianSettingsRequest) => api.updateGuardianSettings(change),
    onSuccess: (settings) => {
      queryClient.setQueryData(queryKeys.settings(), settings);
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.settings() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.status() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.insights.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.activity.all }),
      ]);
    },
  });
}
