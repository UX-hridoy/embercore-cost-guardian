"use client";

import { useEffect, useRef, useState } from "react";

import type { Action } from "@/api";
import { MetricStrip } from "@/components/guardian/metric-strip/metric-strip";
import { SheetBody } from "@/components/ui/sheet";

import { RaiseBudgetDialog } from "../../budget/raise-budget-dialog";
import { isActionMoving } from "../../shared/queries/use-action";
import { useApproveAction, useCancelAction } from "../../shared/queries/use-action-mutations";
import { useActionWatch } from "../action-watch";
import { focusFirstWorking, useKeepFocus } from "../use-keep-focus";
import { ChangesSection } from "../parts/changes-section";
import { PanelFooter } from "../parts/panel-footer";
import { PanelHeader } from "../parts/panel-header";
import { PanelMessage, PanelSkeleton } from "../parts/panel-states";
import { StepsSection } from "../parts/steps-section";
import { pauseTarget, type BudgetReviewInput } from "./budget-input";
import { budgetReviewView } from "./budget-view";
import { DriversSection } from "./drivers-section";
import { useBudgetReviewData } from "./use-budget-review-data";
import { SCROLL_BODY } from "../parts/scroll-body";

/** What the panel shows for a budget finding: loading, not found, an error, or the finding. */
export function BudgetContent({ findingId, onClose }: { findingId: string; onClose: () => void }) {
  const state = useBudgetReviewData(findingId);
  switch (state.status) {
    case "pending":
      return <PanelSkeleton />;
    case "not-found":
      return (
        <PanelMessage
          title="This finding no longer exists"
          detail="It may have been closed or removed. The list on the page is up to date."
          action={{ label: "Close", onClick: onClose }}
        />
      );
    case "no-budget":
      return (
        <PanelMessage
          title="No budget is set"
          detail="Without a monthly limit there is nothing to forecast or pause."
          action={{ label: "Close", onClick: onClose }}
        />
      );
    case "error":
      return (
        <PanelMessage
          tone="danger"
          title="Couldn’t load this finding"
          detail="Nothing is shown, because it could be out of date."
          action={{ label: "Try again", onClick: state.retry, loading: state.retrying }}
        />
      );
    case "success":
      return <BudgetPanel input={state.input} onClose={onClose} />;
  }
}

/**
 * The budget review panel (Figma 03.1 to 03.4): the forecast, what drives
 * spend, the proposed pause rule with what it keeps and loses, its steps,
 * and the buttons. Approving waits for the trigger (03.3), or pauses at
 * once when spend is already past it (03.4). Nothing is paused without a
 * person's approval while hard stop is off (C6).
 */
function BudgetPanel({ input, onClose }: { input: BudgetReviewInput; onClose: () => void }) {
  const view = budgetReviewView(input);
  const watch = useActionWatch();
  const approve = useApproveAction();
  const cancel = useCancelAction();
  const [error, setError] = useState<string | null>(null);
  const [raising, setRaising] = useState(false);
  const footerRef = useRef<HTMLDivElement>(null);
  const { insight, action } = input;

  /** The pressed button turns busy or disappears: focus moves to the first that still works. */
  const refocus = () => requestAnimationFrame(() => focusFirstWorking(footerRef.current));
  const stoppedTitle = `${pauseTarget(input)?.name ?? "The job"} paused`;
  const { watch: startWatching } = watch;
  const moving = isActionMoving(action ?? undefined);
  // A pause that is running (approved past its trigger, or triggered while open) is watched,
  // so its end updates every page even if the panel is closed.
  useEffect(() => {
    if (moving && action) {
      startWatching({ insightId: insight.id, actionId: action.id, stoppedTitle });
    }
  }, [moving, action, insight.id, stoppedTitle, startWatching]);

  useKeepFocus(footerRef, view.phase);

  const fail = (reason: { message: string }) => setError(reason.message);
  const done = (changed: Action) => {
    // An approved rule is remembered too: if Guardian calls it off later, the panel can say why.
    if (isActionMoving(changed) || changed.status === "approved") {
      startWatching({ insightId: insight.id, actionId: changed.id, stoppedTitle });
    }
    refocus();
  };

  return (
    <>
      <PanelHeader header={view.header} />
      <SheetBody {...SCROLL_BODY}>
        <div className="px-6 pb-6">
          <MetricStrip metrics={view.metrics} label="Budget summary" />
        </div>
        <DriversSection drivers={view.drivers} />
        {view.rule ? <ChangesSection changes={view.rule} /> : null}
        {view.steps ? <StepsSection steps={view.steps} /> : null}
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
            approve.mutate({ id: action.id }, { onSuccess: done, onError: fail });
          },
          approving: approve.isPending,
          turnOff: () => {
            if (!action) return;
            setError(null);
            cancel.mutate(action.id, { onSuccess: done, onError: fail });
          },
          turningOff: cancel.isPending,
          raiseBudget: () => setRaising(true),
          // The idle panel's controls; the budget panel draws none of them.
          undo: () => undefined,
          undoing: false,
          protect: () => undefined,
          protecting: false,
          moreMenu: null,
        }}
      />
      <RaiseBudgetDialog
        open={raising}
        onOpenChange={setRaising}
        budget={input.budget}
        project={input.data.project}
        now={input.data.now}
        onRaised={refocus}
      />
    </>
  );
}
