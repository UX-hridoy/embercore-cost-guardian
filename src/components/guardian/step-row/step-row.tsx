import { Check, LoaderCircle, Minus, X, type LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";

import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

/** Where one step of an action stands. */
type StepState = "pending" | "active" | "done" | "failed" | "cancelled";

/**
 * The look of each state. The running step is styled from the
 * `aria-current="step"` attribute on its row, so what is seen and what a
 * screen reader hears cannot fall out of step.
 */
const states: Record<
  StepState,
  {
    /** The state in a word. Shown on the right unless `status` replaces it. */
    word: string;
    /** The icon in the round indicator. A step that has not started shows its number. */
    icon?: LucideIcon;
    iconClass?: string;
    indicator: string;
    text: string;
    status: string;
  }
> = {
  /** Grey number: not started yet. */
  pending: {
    word: "Not started",
    indicator: "border-border-subtle bg-surface-sunken text-muted-foreground",
    text: "text-foreground",
    status: "text-muted-foreground",
  },
  /** Indigo spinner: running now. It turns, unless motion is reduced. */
  active: {
    word: "Running",
    icon: LoaderCircle,
    iconClass: "animate-spin motion-reduce:animate-none",
    indicator:
      "group-aria-[current=step]/step:border-primary-border group-aria-[current=step]/step:bg-primary-subtle group-aria-[current=step]/step:text-data-secondary",
    text: "text-foreground",
    status: "group-aria-[current=step]/step:text-data-secondary",
  },
  /** Mint check: finished. Its text steps back to grey. */
  done: {
    word: "Done",
    icon: Check,
    indicator: "border-status-success-border bg-status-success-subtle text-status-success",
    text: "text-muted-foreground",
    status: "text-muted-foreground",
  },
  /** Red cross: this step failed. */
  failed: {
    word: "Failed",
    icon: X,
    indicator: "border-status-danger-border bg-status-danger-subtle text-status-danger",
    text: "text-foreground",
    status: "text-status-danger",
  },
  /** Amber minus: this step was called off and nothing changed. */
  cancelled: {
    word: "Cancelled",
    icon: Minus,
    indicator: "border-status-warning-border bg-status-warning-subtle text-status-warning",
    text: "text-foreground",
    status: "text-status-warning",
  },
};

/**
 * The list that holds Step Rows: an ordered list, because the order of the
 * steps is part of their meaning. Every Step Row must sit inside one.
 *
 * `role="list"` looks redundant on an `<ol>` but is needed: Safari stops
 * announcing a list as a list once its numbers are removed with CSS.
 */
function Steps({ className, ...props }: ComponentProps<"ol">) {
  return <ol data-slot="steps" role="list" className={cn("flex flex-col", className)} {...props} />;
}

type StepRowProps = Omit<ComponentProps<"li">, "children"> & {
  /** "pending", "active", "done", "failed" or "cancelled". */
  state: StepState;
  /** The step's number as shown while it has not started: "01", "02". */
  number: string;
  /** What the step does: "Take a snapshot of the disk". It wraps when it is long. */
  text: string;
  /**
   * The short note on the right. Left out, a started step shows its state
   * in a word ("Running", "Done", "Failed", "Cancelled") and a step that
   * has not started shows nothing. Give it to show something else: a
   * duration ("about 2 min") or a reason ("Busy again").
   */
  status?: string;
  /** Hides the note on the right. Screen readers still get the state word. */
  hideStatus?: boolean;
};

/**
 * One step of an agent action: a round indicator, the step's text and a
 * short note on the right. Use it inside `Steps`.
 *
 * The indicators of neighbouring steps are joined by a line. The last step
 * in the list has no line; that is worked out from its position, so there
 * is nothing to set.
 *
 * Screen readers: the indicator and the line are decoration. The state is
 * always given in a word, ahead of the note on the right when that note
 * says something else ("Cancelled, Busy again"). The running step carries
 * `aria-current="step"`.
 */
function StepRow({
  state,
  number,
  text,
  status,
  hideStatus = false,
  className,
  ...props
}: StepRowProps) {
  const look = states[state];
  const defaultStatus = state === "pending" ? undefined : look.word;
  const shownStatus = hideStatus ? undefined : (status ?? defaultStatus);
  const needsStateWord = shownStatus !== look.word;

  return (
    <li
      data-slot="step-row"
      data-state={state}
      aria-current={state === "active" ? "step" : undefined}
      className={cn("group/step flex gap-3", className)}
      {...props}
    >
      <span
        data-slot="step-rail"
        aria-hidden="true"
        className="flex shrink-0 flex-col items-center"
      >
        <span
          data-slot="step-indicator"
          className={cn(
            "flex size-5.5 shrink-0 items-center justify-center rounded-full border",
            look.indicator,
          )}
        >
          {look.icon ? (
            <Icon icon={look.icon} className={cn("size-3", look.iconClass)} />
          ) : (
            <span className="text-axis">{number}</span>
          )}
        </span>
        <span
          data-slot="step-connector"
          className="bg-border w-0.5 flex-1 group-last/step:hidden"
        />
      </span>
      <span data-slot="step-text" className={cn("min-w-0 flex-1 pt-px pb-3 text-sm", look.text)}>
        {text}
      </span>
      {shownStatus ? (
        <span
          data-slot="step-status"
          className={cn("text-caption shrink-0 pt-0.5 whitespace-nowrap", look.status)}
        >
          {needsStateWord ? <span className="sr-only">{`${look.word}, `}</span> : null}
          {shownStatus}
        </span>
      ) : (
        <span data-slot="step-status" className="sr-only">
          {look.word}
        </span>
      )}
    </li>
  );
}

export { StepRow, Steps };
export type { StepRowProps, StepState };
