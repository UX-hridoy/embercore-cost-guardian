"use client";

import { Server, ShieldCheck, TriangleAlert, X } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";

import type { Action } from "@/api";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Icon } from "@/components/ui/icon";

import { useSetProtected } from "../../shared/queries/use-insight-mutations";
import { NOT_IN_PROTOTYPE_PATH } from "../../shell/nav-items";
import { DismissDialog } from "./dismiss-dialog";
import { StopWithoutSnapshotDialog } from "./stop-without-snapshot-dialog";

type MoreMenuProps = {
  insightId: string;
  /** The finding's proposal; "Stop without snapshot…" is offered only for a Snapshot & stop waiting for approval. */
  action: Action | null;
  /** The finding's resource: its cluster id (protecting covers every machine) and name. */
  resource: { id: string; name: string; machineCount: number };
  muteDays: number;
  /** True while data is stale: nothing may be stopped (A12). */
  stale: boolean;
  /** Called after a dismissal or protection: the finding has left Needs you. */
  onClosed: () => void;
  /** Called once a stop without snapshot has started. */
  onStarted: (action: Action) => void;
  onError: (message: string) => void;
};

/**
 * "More" and its menu (board 06.1): Dismiss…, Mark as protected, View
 * cluster, and Stop without snapshot… in red behind a line. The two items
 * that end in "…" open a dialog first.
 */
export function MoreMenu({
  insightId,
  action,
  resource,
  muteDays,
  stale,
  onClosed,
  onStarted,
  onError,
}: MoreMenuProps) {
  const [dialog, setDialog] = useState<"dismiss" | "no-snapshot" | null>(null);
  const protect = useSetProtected();
  const canSkipSnapshot = action?.status === "proposed" && action.type === "snapshot-and-stop";
  /**
   * A dialog opens only once the menu has closed and given focus back to
   * "More". Opened sooner, the menu's own focus return (after its fade-out)
   * would take focus away from the dialog, and the dialog would remember a
   * menu item that no longer exists as the place to return to.
   */
  const pendingDialog = useRef<"dismiss" | "no-snapshot" | null>(null);
  const openDialog = (which: "dismiss" | "no-snapshot") => {
    pendingDialog.current = which;
  };
  const afterMenuClosed = () => {
    const which = pendingDialog.current;
    pendingDialog.current = null;
    // Runs as the menu hands focus back to its trigger; the dialog opens right after.
    if (which) setTimeout(() => setDialog(which), 0);
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" loading={protect.isPending}>
            More
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-60" onCloseAutoFocus={afterMenuClosed}>
          <DropdownMenuItem onSelect={() => openDialog("dismiss")}>
            <Icon icon={X} />
            Dismiss…
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() =>
              protect.mutate(resource.id, {
                onSuccess: onClosed,
                onError: (error) => onError(error.message),
              })
            }
          >
            <Icon icon={ShieldCheck} />
            Mark as protected
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href={`${NOT_IN_PROTOTYPE_PATH}/instances`}>
              <Icon icon={Server} />
              View cluster
            </Link>
          </DropdownMenuItem>
          {canSkipSnapshot ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                disabled={stale}
                onSelect={() => openDialog("no-snapshot")}
              >
                <Icon icon={TriangleAlert} />
                Stop without snapshot…
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      <DismissDialog
        open={dialog === "dismiss"}
        onOpenChange={(open) => setDialog(open ? "dismiss" : null)}
        insightId={insightId}
        resource={resource}
        muteDays={muteDays}
        onDone={() => {
          setDialog(null);
          onClosed();
        }}
      />
      {action && canSkipSnapshot ? (
        <StopWithoutSnapshotDialog
          open={dialog === "no-snapshot"}
          onOpenChange={(open) => setDialog(open ? "no-snapshot" : null)}
          action={action}
          machineCount={resource.machineCount}
          onStarted={onStarted}
          onError={onError}
        />
      ) : null}
    </>
  );
}
