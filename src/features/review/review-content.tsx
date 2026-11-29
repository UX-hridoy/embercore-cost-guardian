"use client";

import { useEffect, useRef, useState } from "react";

import type { Action } from "@/api";
import { MetricStrip } from "@/components/guardian/metric-strip/metric-strip";
import { SheetBody } from "@/components/ui/sheet";

import {
  useApproveAction,
  useRetryAction,
  useUndoAction,
} from "../shared/queries/use-action-mutations";
import { useGuardianSettings } from "../shared/queries/use-guardian-settings";
import { useSetProtected } from "../shared/queries/use-insight-mutations";
import { isActionMoving } from "../shared/queries/use-action";
import { useActionWatch } from "./action-watch";
import { MoreMenu } from "./menus/more-menu";
import { StopWithoutSnapshotDialog } from "./menus/stop-without-snapshot-dialog";
import { failureKind } from "./model/review-header";
import { reviewView, type ReviewView } from "./model/review-view";
import { ChangesSection } from "./parts/changes-section";
import { EvidenceSection } from "./parts/evidence-section";
import { PanelFooter } from "./parts/panel-footer";
import { PanelHeader } from "./parts/panel-header";
import { StepsSection } from "./parts/steps-section";
import { PanelMessage, PanelSkeleton } from "./parts/panel-states";
import type { ReviewInput } from "./model/review-input";
import { focusFirstWorking, useKeepFocus } from "./use-keep-focus";
import { useReviewData } from "./use-review-data";
import { SCROLL_BODY } from "./parts/scroll-body";

/** The default of the "After “actually busy”" setting, until the settings arrive. */
const DEFAULT_MUTE_DAYS = 7;

/** What the panel shows for one finding: loading, not found, an error, or the finding. */
export function ReviewContent({ findingId, onClose }: { findingId: string; onClose: () => void }) {
  const state = useReviewData(findingId);
  if (state.status === "pending") return <PanelSkeleton />;
  if (state.status === "not-found") {
    return (
      <PanelMessage
        title="This finding no longer exists"
        detail="It may have been closed or removed. The list on the page is up to date."
        action={{ label: "Close", onClick: onClose }}
      />
    );
  }
  if (state.status === "error") {
    return (
      <PanelMessage
        tone="danger"
        title="Couldn’t load this finding"
        detail="Nothing is shown, because it could be out of date."
        action={{ label: "Try again", onClick: state.retry, loading: state.retrying }}
      />
    );
  }
  const view = reviewView(state.input);
  if (!view) {
    return (
      <PanelMessage
        title="This finding’s machines are gone"
        detail="They are no longer in the project, so there is nothing to review."
        action={{ label: "Close", onClick: onClose }}
      />
    );
  }
  return <FindingPanel input={state.input} view={view} onClose={onClose} />;
}

/** The finding in its current state, with what the buttons do. */
function FindingPanel({
  input,
  view,
  onClose,
}: {
  input: ReviewInput;
  view: ReviewView;
  onClose: () => void;
}) {
  const watch = useActionWatch();
  const approve = useApproveAction();
  const undo = useUndoAction();
  const retry = useRetryAction();
  const protect = useSetProtected();
  const [withoutSnapshotOpen, setWithoutSnapshotOpen] = useState(false);
  const settings = useGuardianSettings();
  const [error, setError] = useState<string | null>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  const { insight, action } = input;

  /**
   * Watches an action this panel started, so its end updates every page. The pressed
   * button turns into a busy one, which cannot hold focus: focus moves to the first
   * button that still works ("Close panel").
   */
  const follow = (started: Action) => {
    watch.watch({ insightId: insight.id, actionId: started.id, stoppedTitle: view.stoppedTitle });
    requestAnimationFrame(() => focusFirstWorking(footerRef.current));
  };
  const { watch: startWatching } = watch;
  const moving = isActionMoving(action ?? undefined);
  useEffect(() => {
    if (moving && action) {
      startWatching({
        insightId: insight.id,
        actionId: action.id,
        stoppedTitle: view.stoppedTitle,
      });
    }
  }, [moving, action, insight.id, view.stoppedTitle, startWatching]);

  useKeepFocus(footerRef, view.phase);

  const fail = (reason: { message: string }) => setError(reason.message);
  const resource = {
    id: view.facts.id,
    name: view.facts.name,
    machineCount: view.facts.machineCount,
  };

  return (
    <>
      <PanelHeader header={view.header} />
      <SheetBody {...SCROLL_BODY}>
        <div className="px-6 pb-6">
          <MetricStrip metrics={view.metrics} label="Finding summary" />
        </div>
        {view.evidence ? <EvidenceSection evidence={view.evidence} /> : null}
        {view.steps && view.stepsFirst ? (
          <StepsSection steps={view.steps} note={view.stepsNote} />
        ) : null}
        {view.changes ? <ChangesSection changes={view.changes} /> : null}
        {view.steps && !view.stepsFirst ? <StepsSection steps={view.steps} /> : null}
      </SheetBody>
      <PanelFooter
        ref={footerRef}
        footer={view.footer}
        error={error}
        handlers={{
          close: onClose,
          approve: () => {
            if (!action) return;
            setError(null);
            approve.mutate({ id: action.id }, { onSuccess: follow, onError: fail });
          },
          approving: approve.isPending,
          undo: () => {
            if (!action) return;
            setError(null);
            undo.mutate(action.id, { onSuccess: follow, onError: fail });
          },
          undoing: undo.isPending,
          protect: () => {
            setError(null);
            protect.mutate(view.facts.id, { onSuccess: onClose, onError: fail });
          },
          protecting: protect.isPending,
          // A failed restart is retried with Undo while the window is open (B10);
          // any other failure with Retry, from the re-check (B4, B8).
          retry: () => {
            if (!action) return;
            setError(null);
            if (failureKind(action) === "undo") {
              undo.mutate(action.id, { onSuccess: follow, onError: fail });
            } else {
              retry.mutate({ id: action.id }, { onSuccess: follow, onError: fail });
            }
          },
          retrying: retry.isPending || (failureKind(action) === "undo" && undo.isPending),
          retryWithoutSnapshot: () => setWithoutSnapshotOpen(true),
          moreMenu: (
            <MoreMenu
              insightId={insight.id}
              action={action}
              resource={resource}
              muteDays={settings.data?.idleRule.muteDays ?? DEFAULT_MUTE_DAYS}
              stale={input.stale}
              onClosed={onClose}
              onStarted={(started) => {
                setError(null);
                follow(started);
              }}
              onError={(message) => setError(message)}
            />
          ),
        }}
      />
      {action && view.phase === "failed" && failureKind(action) === "snapshot" ? (
        <StopWithoutSnapshotDialog
          open={withoutSnapshotOpen}
          onOpenChange={setWithoutSnapshotOpen}
          action={action}
          mode="retry"
          machineCount={view.facts.machineCount}
          onStarted={(started) => {
            setError(null);
            follow(started);
          }}
          onError={(message) => setError(message)}
        />
      ) : null}
    </>
  );
}
