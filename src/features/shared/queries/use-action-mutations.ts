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
