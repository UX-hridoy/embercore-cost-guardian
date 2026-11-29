"use client";

import Link from "next/link";
import { useId, type ReactNode, type Ref } from "react";

import { Callout } from "@/components/guardian/callout/callout";
import { Button } from "@/components/ui/button";
import { SheetFooter } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

import { ACTIVITY_PATH, GUARDRAILS_PATH, NOT_IN_PROTOTYPE_PATH } from "../../shell/nav-items";
import type { FooterAction, FooterNote, FooterView } from "../model/review-footer";

const LINK_TARGET: Record<Extract<FooterAction, { kind: "link" }>["target"], string> = {
  activity: ACTIVITY_PATH,
  instances: `${NOT_IN_PROTOTYPE_PATH}/instances`,
  billing: `${NOT_IN_PROTOTYPE_PATH}/billing`,
  guardrails: GUARDRAILS_PATH,
  support: `${NOT_IN_PROTOTYPE_PATH}/get-help`,
};

const DOT: Record<FooterNote["tone"], string> = {
  success: "bg-status-success",
  neutral: "bg-foreground",
  warning: "bg-status-warning",
  danger: "bg-status-danger",
};

/** What the panel does for the buttons that act; the rest are links or close it. */
export type FooterHandlers = {
  approve: () => void;
  approving: boolean;
  close: () => void;
  undo: () => void;
  undoing: boolean;
  protect: () => void;
  protecting: boolean;
  /** Runs a failed action again (`retryAction`, or `undoAction` for a failed restart). */
  retry?: () => void;
  retrying?: boolean;
  /** Opens the confirmation to retry without the snapshot that failed (02.16). */
  retryWithoutSnapshot?: () => void;
  /** Opens "Raise the budget" (03.x). */
  raiseBudget?: () => void;
  /** Turns the waiting budget rule off (03.3). */
  turnOff?: () => void;
  turningOff?: boolean;
  /** The More menu, drawn by the panel because it needs the finding. */
  moreMenu: ReactNode;
};

type PanelFooterProps = {
  footer: FooterView;
  handlers: FooterHandlers;
  /** A refused change, in plain English, shown above the note. */
  error: string | null;
  ref?: Ref<HTMLDivElement>;
};

/**
 * The bottom of the review panel (Figma 02.1, 03.1): the restart note with its
 * dot, then the buttons, the last one pushed to the right. A disabled
 * primary button points screen readers at the note for its reason.
 */
export function PanelFooter({ footer, handlers, error, ref }: PanelFooterProps) {
  const noteId = useId();
  const { note, actions } = footer;
  const last = actions.at(-1);
  const pushLast = last !== undefined && actions.length > 1 && isQuiet(last);

  return (
    <SheetFooter ref={ref}>
      {error ? <Callout tone="danger" label="Couldn’t do that" message={error} /> : null}
      {note ? (
        <div id={noteId} className="flex items-start gap-2.5">
          <span aria-hidden="true" className="flex h-4.5 w-1.5 shrink-0 items-center">
            <span className={cn("size-1.5 rounded-full", DOT[note.tone])} />
          </span>
          <p className="text-caption min-w-0 flex-1">
            {note.lead ? (
              <>
                <span className="text-foreground">{note.lead}</span>{" "}
                <span className="text-muted-foreground">{note.text}</span>
              </>
            ) : (
              <span className="text-foreground">{note.text}</span>
            )}
          </p>
        </div>
      ) : null}
      <div className="flex items-center gap-2">
        {actions.map((action, index) => (
          // Keyed by place, so a button that changes role keeps its focus.
          <FooterButton
            key={index}
            action={action}
            handlers={handlers}
            reasonId={note ? noteId : undefined}
            pushed={pushLast && index === actions.length - 1}
          />
        ))}
      </div>
    </SheetFooter>
  );
}

/** A quiet action (a ghost button or a menu) sits apart, on the right. */
function isQuiet(action: FooterAction): boolean {
  return (
    action.kind === "more" ||
    action.kind === "protect" ||
    action.kind === "retry-without-snapshot" ||
    (action.kind === "raise-budget" && !action.primary) ||
    (action.kind === "link" && action.variant === "ghost")
  );
}

function FooterButton({
  action,
  handlers,
  reasonId,
  pushed,
}: {
  action: FooterAction;
  handlers: FooterHandlers;
  reasonId?: string;
  pushed: boolean;
}) {
  const place = pushed ? "ml-auto" : undefined;
  switch (action.kind) {
    case "approve":
      return (
        <Button
          loading={handlers.approving}
          disabled={action.disabled}
          aria-describedby={action.disabled ? reasonId : undefined}
          onClick={handlers.approve}
        >
          {action.label}
        </Button>
      );
    case "working":
      return <Button loading>{action.label}</Button>;
    case "close":
      return (
        <Button variant={action.primary ? "default" : "outline"} onClick={handlers.close}>
          {action.label}
        </Button>
      );
    case "retry":
      return (
        <Button
          loading={handlers.retrying}
          disabled={action.disabled}
          aria-describedby={action.disabled ? reasonId : undefined}
          onClick={handlers.retry}
        >
          {action.label}
        </Button>
      );
    case "retry-without-snapshot":
      return (
        <Button variant="ghost" className={place} onClick={handlers.retryWithoutSnapshot}>
          Stop without snapshot
        </Button>
      );
    case "raise-budget":
      return (
        <Button
          variant={action.primary ? "default" : "ghost"}
          className={place}
          onClick={handlers.raiseBudget}
        >
          Raise budget
        </Button>
      );
    case "turn-off":
      return (
        <Button variant="outline" loading={handlers.turningOff} onClick={handlers.turnOff}>
          Turn off rule
        </Button>
      );
    case "unavailable":
      return (
        <Button variant="outline" disabled aria-describedby={reasonId}>
          {action.label}
        </Button>
      );
    case "undo":
      return (
        <Button variant="outline" loading={handlers.undoing} onClick={handlers.undo}>
          {action.label}
        </Button>
      );
    case "more":
      return <span className={place}>{handlers.moreMenu}</span>;
    case "protect":
      return (
        <Button
          variant="ghost"
          className={place}
          loading={handlers.protecting}
          onClick={handlers.protect}
        >
          Mark as protected
        </Button>
      );
    case "link":
      return (
        <Button asChild variant={action.variant} className={place}>
          <Link href={LINK_TARGET[action.target]}>{action.label}</Link>
        </Button>
      );
  }
}
