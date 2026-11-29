/**
 * The steps of the action, as the panel lists them: what Guardian will do
 * (02.1), how far it got (02.2, 02.5), and what it did (02.3, 02.6, 02.8).
 */
import type { Action, ActionStep } from "@/api";
import type { StepState } from "@/components/guardian/step-row/step-row";

import { formatClock, formatDuration, formatEstimate } from "../../shared/format";
import { isAutomatic } from "./review-header";
import type { ReviewPhase } from "./review-phase";

export type StepView = { number: string; text: string; state: StepState; status?: string };

export type StepsView = {
  heading: string;
  /** The note on the right of the heading: "about 3 minutes", "step 3 of 4", "took 2 min 48 s". */
  meta: string;
  steps: StepView[];
  /** True while the steps move: the list is then announced politely as it changes. */
  live: boolean;
};

const STATE: Record<ActionStep["status"], StepState> = {
  pending: "pending",
  running: "active",
  done: "done",
  failed: "failed",
  cancelled: "cancelled",
};

export const stepNumber = (index: number) => String(index + 1).padStart(2, "0");

/** Whole seconds between the first step's start and the last step's end. */
export function took(steps: readonly ActionStep[]): string {
  const start = steps[0]?.startedAt;
  const end = steps.findLast((step) => step.finishedAt)?.finishedAt;
  return start && end ? `took ${formatDuration(Date.parse(end) - Date.parse(start))}` : "";
}

/** "step 3 of 4": the running step, or the last one that started. */
export function position(steps: readonly ActionStep[]): string {
  const current = steps.findLastIndex((step) => step.status !== "pending");
  return `step ${Math.max(1, current + 1)} of ${steps.length}`;
}

/** Steps that have started show their state; the others "Waiting" while the action runs. */
export function progressSteps(steps: readonly ActionStep[], pendingStatus: string): StepView[] {
  return steps.map((step, index) => ({
    number: stepNumber(index),
    text: step.label,
    state: STATE[step.status],
    status: step.status === "pending" ? pendingStatus : undefined,
  }));
}

/** The word beside a re-check that called the action off, from why it did (02.14, 02.15). */
const CANCELLED_WORD: Partial<Record<string, string>> = {
  "became-busy": "Busy again",
  "stopped-by-other": "Not needed",
};

/**
 * The steps for each phase. `resolvedReason` is the finding's: after a
 * re-check that said no, it names why ("Busy again", "Not needed").
 */
export function reviewSteps(
  action: Action | null,
  phase: ReviewPhase,
  resolvedReason: string | null = null,
): StepsView | null {
  if (!action) return null;
  switch (phase) {
    case "proposal": {
      const total = action.steps.reduce((sum, step) => sum + (step.estimatedSeconds ?? 0), 0);
      return {
        heading: "How Guardian will do it",
        meta: formatEstimate(total, "long"),
        live: false,
        steps: action.steps.map((step, index) => ({
          number: stepNumber(index),
          // Before approval the stop step says what it waits for (02.1).
          text:
            action.type === "snapshot-and-stop" && index === 2
              ? `${step.label}, only if the snapshot succeeds`
              : step.label,
          state: "pending",
          status:
            step.estimatedSeconds === null ? undefined : formatEstimate(step.estimatedSeconds),
        })),
      };
    }
    case "running":
      return {
        heading: "Progress",
        meta: position(action.steps),
        live: true,
        steps: progressSteps(action.steps, "Waiting"),
      };
    case "done": {
      const start = action.steps[0]?.startedAt;
      const length = took(action.steps);
      return {
        heading: "What Guardian did",
        meta: isAutomatic(action) && start ? `at ${formatClock(start)} · ${length}` : length,
        live: false,
        steps: progressSteps(action.steps, "Not started"),
      };
    }
    case "undoing":
      return {
        heading: "Progress",
        meta: position(action.undoSteps),
        live: true,
        steps: progressSteps(action.undoSteps, "Waiting"),
      };
    case "undone":
      return {
        heading: "What happened",
        meta: took(action.undoSteps),
        live: false,
        steps: progressSteps(action.undoSteps, "Not started"),
      };
    case "failed":
    case "cancelled": {
      const undo = action.undoSteps.length > 0;
      const steps = undo ? action.undoSteps : action.steps;
      const stoppedAt = steps.findIndex(
        (step) => step.status === "failed" || step.status === "cancelled",
      );
      const word = phase === "cancelled" ? CANCELLED_WORD[resolvedReason ?? ""] : undefined;
      return {
        heading: "What happened",
        meta:
          stoppedAt === -1
            ? ""
            : `${phase === "cancelled" ? "cancelled" : "stopped"} at step ${stoppedAt + 1}`,
        live: false,
        steps: progressSteps(steps, "Not started").map((step, index) =>
          index === stoppedAt && word ? { ...step, status: word } : step,
        ),
      };
    }
    default:
      return null;
  }
}
