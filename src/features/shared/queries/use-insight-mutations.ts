"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { DismissReason } from "@/api";

import { useDataLayer } from "../data-layer";
import { refreshAfterChange } from "./refresh-after-change";

/** Hides a finding until a time (`snoozeInsight`); it moves to Watching until then. */
export function useSnoozeInsight() {
  const { api } = useDataLayer();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, until }: { id: string; until: string }) => api.snoozeInsight(id, until),
    onSuccess: () => refreshAfterChange(queryClient),
  });
}

/**
 * Dismisses a finding with a reason (`dismissInsight`). "actually-busy"
 * mutes it for the "After “actually busy”" setting's days.
 */
export function useDismissInsight() {
  const { api } = useDataLayer();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: DismissReason }) =>
      api.dismissInsight(id, reason),
    onSuccess: () => refreshAfterChange(queryClient),
  });
}

/**
 * Marks a resource protected (`setProtected`): Guardian never flags or
 * touches it again, and its open findings move to Watching.
 */
export function useSetProtected() {
  const { api } = useDataLayer();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (resourceId: string) => api.setProtected(resourceId, true),
    onSuccess: () => refreshAfterChange(queryClient),
  });
}
