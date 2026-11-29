"use client";

import type { Action } from "@/api";
import { ConfirmDialog } from "@/components/guardian/confirm-dialog/confirm-dialog";

import { formatGigabytes, formatUpTo } from "../../shared/format";
import { useApproveAction, useRetryAction } from "../../shared/queries/use-action-mutations";

type StopWithoutSnapshotDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The proposal to run without its snapshot, or the action whose snapshot failed. */
  action: Action;
  /**
   * "approve" approves a proposal without its snapshot (02.17, the More
   * menu); "retry" retries an action whose snapshot failed without one (02.16).
   */
  mode?: "approve" | "retry";
  /** One machine or several, for the description's wording. */
  machineCount: number;
  /** Called with the running action once the stop has started. */
  onStarted: (action: Action) => void;
  /** Called with the plain-English reason when the stop is refused. */
  onError: (message: string) => void;
};

/**
 * The second, explicit confirmation of "Stop without snapshot" (edge case
 * B5, screen 02.17). It says what is kept and what is missing; focus starts
 * on Cancel and the red button states the action. Confirming approves the
 * proposal (or, after a failed snapshot, retries the action) with
 * `withoutSnapshot`, so the stop runs with no snapshot step.
 * The saving shown is the full price: nothing is stored.
 */
export function StopWithoutSnapshotDialog({
  open,
  onOpenChange,
  action,
  mode = "approve",
  machineCount,
  onStarted,
  onError,
}: StopWithoutSnapshotDialogProps) {
  const approve = useApproveAction();
  const retry = useRetryAction();
  const run = mode === "retry" ? retry : approve;
  const fullSaving = action.savingsPerDay + action.snapshotStoragePerDay;
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Stop without a safety copy?"
      description={`The ${machineCount === 1 ? "instance" : "cluster"} stops now and no snapshot is taken.`}
      rows={[
        {
          icon: "keep",
          label: "Kept",
          value: `The ${formatGigabytes(action.snapshotSizeGb)} disk stays attached`,
        },
        {
          icon: "lose",
          label: "Missing",
          value: "A snapshot. If the disk is damaged later, there is no way back",
        },
        { icon: "save", label: "Saves", value: "If it stays idle", amount: formatUpTo(fullSaving) },
      ]}
      confirmLabel="Stop without snapshot"
      loading={run.isPending}
      loadingLabel="Stopping"
      onConfirm={() =>
        run.mutate(
          { id: action.id, options: { withoutSnapshot: true } },
          {
            onSuccess: (started) => {
              onOpenChange(false);
              onStarted(started);
            },
            onError: (error) => {
              onOpenChange(false);
              onError(error.message);
            },
          },
        )
      }
    />
  );
}
