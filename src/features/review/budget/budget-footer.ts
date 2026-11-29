/**
 * The steps and the footer of the budget review panel (Figma 03.1 to
 * 03.4). Nothing happens until spend reaches the trigger, and Guardian
 * never pauses a job by itself while hard stop is off (edge case C6).
 */
import { formatDuration, formatEstimate, formatClock, formatFirstName } from "../../shared/format";
import type { FooterView } from "../model/review-footer";
import { position, progressSteps, stepNumber, took, type StepsView } from "../model/review-steps";
import {
  checkpointKnown,
  overBudget,
  pastTrigger,
  pauseTarget,
  type BudgetPhase,
  type BudgetReviewInput,
} from "./budget-input";
import { triggerText } from "./budget-header";

/** The steps before they run, with what each waits for (03.1, 03.3). */
function plannedSteps(input: BudgetReviewInput, heading: string, meta: string): StepsView {
  const steps = input.action?.steps ?? [];
  const trigger = triggerText(input);
  return {
    heading,
    meta,
    live: false,
    steps: steps.map((step, index) => ({
      number: stepNumber(index),
      text: step.label,
      state: "pending",
      status:
        index === 0
          ? pastTrigger(input)
            ? "already reached"
            : `at ${trigger}`
          : index === 1 && step.estimatedSeconds !== null
            ? `up to ${formatDuration(step.estimatedSeconds * 1000)}`
            : step.estimatedSeconds !== null
              ? formatEstimate(step.estimatedSeconds)
              : undefined,
    })),
  };
}

export function budgetSteps(input: BudgetReviewInput, phase: BudgetPhase): StepsView | null {
  const { action } = input;
  if (!action) return null;
  switch (phase) {
    case "proposal": {
      const total = action.steps.reduce((sum, step) => sum + (step.estimatedSeconds ?? 0), 0);
      return plannedSteps(input, "How Guardian will do it", formatEstimate(total, "long"));
    }
    case "rule-on":
      return plannedSteps(input, "What Guardian will do", `waiting for ${triggerText(input)}`);
    case "running":
      return {
        heading: "Progress",
        meta: position(action.steps),
        live: true,
        steps: progressSteps(action.steps, "Waiting"),
      };
    case "paused":
      return {
        heading: "How Guardian did it",
        meta: took(action.steps),
        live: false,
        steps: progressSteps(action.steps, "Not started"),
      };
    case "failed":
      return {
        heading: "What happened",
        meta: "",
        live: false,
        steps: progressSteps(action.steps, "Not started"),
      };
    case "cancelled": {
      const at = action.steps.findIndex((step) => step.status === "cancelled");
      return {
        heading: "What happened",
        meta: at === -1 ? "" : `cancelled at step ${at + 1}`,
        live: false,
        steps: progressSteps(action.steps, "Not started"),
      };
    }
    default:
      return null;
  }
}

const activity = {
  kind: "link",
  label: "View in activity",
  target: "activity",
  variant: "ghost",
} as const;

export function budgetFooter(input: BudgetReviewInput, phase: BudgetPhase): FooterView {
  const { action, budget } = input;
  const target = pauseTarget(input)?.name ?? "the job";
  const trigger = triggerText(input);
  const raise = { kind: "raise-budget", primary: false } as const;

  switch (phase) {
    case "proposal": {
      const now = pastTrigger(input);
      const text = overBudget(budget)
        ? budget.hardStopEnabled
          ? `Approving pauses ${target} now, after it saves.`
          : `Hard stop is off, so nothing was stopped. Approving pauses ${target} now, after it saves.`
        : now
          ? `Spend is already past ${trigger}, so approving pauses ${target} now, after it saves.`
          : checkpointKnown(pauseTarget(input))
            ? `Restartable from the last checkpoint. Nothing happens until spend reaches ${trigger}.`
            : `Nothing happens until spend reaches ${trigger}. Guardian tells you first.`;
      return {
        note: input.stale
          ? { tone: "warning", text: "Data is not fresh. Guardian won’t act until it is." }
          : { tone: now ? "warning" : "success", text },
        actions: [
          { kind: "approve", label: "Approve pause rule", disabled: input.stale || !action },
          { kind: "close", label: "Cancel", primary: false },
          raise,
        ],
      };
    }
    case "rule-on": {
      const approvedAt = action?.steps[0]?.startedAt;
      const by = action?.approvedBy;
      return {
        note: {
          tone: "success",
          text: `Approved${by ? ` by ${formatFirstName(by)}` : ""}${approvedAt ? ` at ${formatClock(approvedAt)}` : ""}. You can turn it off at any time.`,
        },
        actions: [{ kind: "close", label: "Done", primary: true }, { kind: "turn-off" }, raise],
      };
    }
    case "running":
      return {
        note: {
          tone: "neutral",
          lead: "Waiting for the job to save.",
          text: "It stops once its work is saved.",
        },
        actions: [
          { kind: "working", label: "Pausing" },
          { kind: "close", label: "Close panel", primary: false },
        ],
      };
    case "paused":
      return {
        note: {
          tone: "success",
          text: "Resuming would trigger the rule again. Raise the budget or stop something else first.",
        },
        actions: [
          { kind: "raise-budget", primary: true },
          { kind: "unavailable", label: "Resume job" },
          activity,
        ],
      };
    case "failed":
      return {
        note: { tone: "danger", text: "Nothing else was changed." },
        actions: [{ kind: "close", label: "Close", primary: true }, activity],
      };
    case "cancelled":
      return {
        note: { tone: "success", text: "Nothing was changed. Guardian keeps watching." },
        actions: [{ kind: "close", label: "Close", primary: true }, raise, activity],
      };
    case "closed":
      return {
        note: { tone: "success", text: "Nothing needs you." },
        actions: [{ kind: "close", label: "Close", primary: true }, activity],
      };
  }
}
