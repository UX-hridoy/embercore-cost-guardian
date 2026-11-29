"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { Action, RunActionRequest } from "@/api";

import { useDataLayer } from "../data-layer";
import { queryKeys } from "./query-keys";
import { refreshAfterChange } from "./refresh-after-change";

/**
 * The changes a person makes to an action from the review panel. Each one
 * puts the answer in the cache at once (so the panel switches state without
 * waiting for a read) and then reads again everything it touched.
 */
function useActionMutation<Variables>(run: (variables: Variables) => Promise<Action>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: (action) => {
      queryClient.setQueryData(queryKeys.actions.detail(action.id), action);
      return refreshAfterChange(queryClient);
    },
  });
}

/** Approves a proposal (`approveAction`), optionally without its snapshot (B5). */
export function useApproveAction() {
  const { api } = useDataLayer();
  return useActionMutation(({ id, options }: { id: string; options?: RunActionRequest }) =>
    api.approveAction(id, options),
  );
}

/** Undoes a completed stop while its window is open (`undoAction`). */
export function useUndoAction() {
  const { api } = useDataLayer();
  return useActionMutation((id: string) => api.undoAction(id));
}

/**
 * Runs a failed action again (`retryAction`): from the re-check, skipping
 * a snapshot that already exists (B8). `{ withoutSnapshot: true }` retries a
 * failed snapshot as a stop without one (B5). A failed restart is retried
 * with `useUndoAction` instead (B10).
 */
export function useRetryAction() {
  const { api } = useDataLayer();
  return useActionMutation(({ id, options }: { id: string; options?: RunActionRequest }) =>
    api.retryAction(id, options),
  );
}

/**
 * Withdraws a proposal, or turns off a budget rule still waiting for its
 * trigger (`cancelAction`, screen 03.3). The finding then proposes a fresh
 * rule, which the refresh brings in.
 */
export function useCancelAction() {
  const { api } = useDataLayer();
  return useActionMutation((id: string) => api.cancelAction(id));
}
