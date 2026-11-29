/**
 * The bottom of the review panel: one line that says what can and cannot
 * be undone, and the buttons. The words are honest about what a stop keeps
 * ("Restartable", never "reversible"; agent-how-it-works.md, section 5).
 */
import { formatAge, formatClock, formatCountdown } from "../../shared/format";
import { failureKind, isAutomatic, undoOpen } from "./review-header";
import type { ResourceFacts, ReviewInput } from "./review-input";
import type { ReviewPhase } from "./review-phase";

export type FooterNote = {
  /** The dot before the line: mint when it reassures, plain while working, amber or red for a problem. */
  tone: "success" | "neutral" | "warning" | "danger";
  /** A few words in the main text color before the rest ("Snapshot is safe."). */
  lead?: string;
  text: string;
};

/** What a footer button does. The panel turns each into its control. */
export type FooterAction =
  | { kind: "approve"; label: string; disabled: boolean }
  | { kind: "working"; label: string }
  | { kind: "close"; label: string; primary: boolean }
  | { kind: "undo"; label: string }
  /** Runs a failed action again: "Retry snapshot", "Retry stop", "Retry restart" (02.16–02.19). */
  | { kind: "retry"; label: string; disabled: boolean }
  /** Opens the second confirmation to go on without the snapshot that failed (02.16). */
  | { kind: "retry-without-snapshot" }
  /** Opens "Raise the budget" (board 06.1): the primary button after a pause (03.4), else quiet. */
  | { kind: "raise-budget"; primary: boolean }
  /** Turns a waiting budget rule off (03.3): `cancelAction`. */
  | { kind: "turn-off" }
  /** A button shown but unavailable, its reason in the note: "Resume job" (03.4). */
  | { kind: "unavailable"; label: string }
  | { kind: "more" }
  | { kind: "protect" }
  | {
      kind: "link";
      label: string;
      target: "activity" | "instances" | "billing" | "guardrails" | "support";
      variant: "outline" | "ghost";
    };

export type FooterView = { note: FooterNote | null; actions: FooterAction[] };

const activity: FooterAction = {
  kind: "link",
  label: "View in activity",
  target: "activity",
  variant: "ghost",
};

/** The running action's step, in a word for the busy button and a line for the note (02.2). */
function workingWords(input: ReviewInput): { label: string; note: FooterNote } {
  const steps = input.action?.steps ?? [];
  const running = steps.findIndex((step) => step.status === "running");
  // Between two steps nothing runs for a moment: the next one is the one after the last done.
  const current =
    running !== -1 ? running : steps.findLastIndex((step) => step.status === "done") + 1;
  const stopping = current >= steps.length - 2;
  if (current <= 0) {
    return {
      label: "Checking",
      note: { tone: "neutral", lead: "Checking first.", text: "Nothing has changed yet." },
    };
  }
  if (!stopping) {
    return {
      label: "Snapshotting",
      note: {
        tone: "neutral",
        lead: "Taking the snapshot.",
        text: "Nothing stops until it is saved.",
      },
    };
  }
  return {
    label: "Stopping",
    note: {
      tone: "neutral",
      lead: input.action?.withoutSnapshot ? "No snapshot." : "Snapshot is safe.",
      text: "The instances are stopping now. You can undo for 10 minutes once this finishes.",
    },
  };
}

const support: FooterAction = {
  kind: "link",
  label: "Contact support",
  target: "support",
  variant: "ghost",
};

/**
 * After a failed step (02.16, 02.18, 02.19): what is safe, and Retry.
 * Retry is refused on stale data like an approval, so it is disabled then.
 * A failed restart can be retried only while the undo window is open (B10).
 */
function failedFooter(input: ReviewInput, facts: ResourceFacts): FooterView {
  const { action, now } = input;
  const close: FooterAction = { kind: "close", label: "Close", primary: false };
  const blocked = input.stale;
  const staleNote: FooterNote = {
    tone: "warning",
    text: `Data is ${formatAge(input.dataAgeMs)} old. Guardian won’t act until it is fresh.`,
  };
  switch (failureKind(action)) {
    case "undo":
      if (!undoOpen(action, now)) {
        return {
          note: {
            tone: "danger",
            text: `Still stopped. The undo window has closed; restart from the snapshot when ${facts.gpuModel}s are available.`,
          },
          actions: [
            { kind: "close", label: "Close", primary: true },
            {
              kind: "link",
              label: "Restart from snapshot",
              target: "instances",
              variant: "outline",
            },
            support,
          ],
        };
      }
      return {
        note: {
          tone: "danger",
          text: "Still stopped. Files are safe in the snapshot. Nothing is being billed.",
        },
        actions: [{ kind: "retry", label: "Retry restart", disabled: false }, close, support],
      };
    case "snapshot":
      return {
        note: blocked
          ? staleNote
          : {
              tone: "danger",
              text: "Nothing was changed. Without a snapshot there is no safety copy of the disk.",
            },
        actions: [
          { kind: "retry", label: "Retry snapshot", disabled: blocked },
          close,
          { kind: "retry-without-snapshot" },
        ],
      };
    case "stop":
      return {
        note: blocked
          ? staleNote
          : {
              tone: "danger",
              text: action?.withoutSnapshot
                ? "Still running and still billed."
                : "Still running and still billed. Your snapshot is safe.",
            },
        actions: [{ kind: "retry", label: "Retry stop", disabled: blocked }, close, support],
      };
    default:
      return {
        note: blocked ? staleNote : { tone: "danger", text: "Nothing else was changed." },
        actions: [{ kind: "retry", label: "Retry", disabled: blocked }, close, support],
      };
  }
}

export function reviewFooter(
  input: ReviewInput,
  facts: ResourceFacts,
  phase: ReviewPhase,
): FooterView {
  const { action, now } = input;
  const gpus = `${facts.gpuModel}s`;
  const close = (label: string, primary = false): FooterAction => ({
    kind: "close",
    label,
    primary,
  });
  const restartFrom = action?.withoutSnapshot ? "its disk" : "the snapshot";

  switch (phase) {
    case "proposal": {
      const note: FooterNote = input.stale
        ? {
            tone: "warning",
            text: `Data is ${formatAge(input.dataAgeMs)} old. Guardian won’t act until it is fresh.`,
          }
        : facts.scratchDiskGb > 0
          ? {
              tone: "success",
              text: "Restartable, but the scratch disk is not kept. Undo within 10 minutes brings back the GPUs, not that data.",
            }
          : {
              tone: "success",
              text: `Restartable. Files are kept; running programs are not. Undo is guaranteed for 10 minutes. After that, restart when ${gpus} are available.`,
            };
      return {
        note,
        actions: [
          { kind: "approve", label: "Snapshot & stop", disabled: input.stale },
          close("Cancel"),
          { kind: "more" },
        ],
      };
    }
    case "watching": {
      const low = input.insight.confidence === "low";
      return {
        note: {
          tone: "success",
          text: low
            ? "Guardian never proposes a stop on low confidence."
            : "No action proposed. Guardian keeps watching.",
        },
        actions: [close("Close"), ...(facts.protected ? [] : [{ kind: "protect" } as const])],
      };
    }
    case "commitment":
      return {
        note: {
          tone: "success",
          text: "No action proposed. Guardian reports unused prepaid capacity, it never stops it.",
        },
        actions: [
          close("Close"),
          { kind: "link", label: "View reservation", target: "billing", variant: "ghost" },
        ],
      };
    case "running": {
      const words = workingWords(input);
      return {
        note: words.note,
        actions: [{ kind: "working", label: words.label }, close("Close panel")],
      };
    }
    case "done": {
      const automatic = isAutomatic(action);
      if (undoOpen(action, now) && action?.undoExpiresAt) {
        return {
          note: {
            tone: "neutral",
            text: `Restartable. Undo restarts the cluster on the same GPUs; running programs are not restored. After 10 minutes, restart when ${gpus} are available.`,
          },
          actions: [
            close("Done", true),
            {
              kind: "undo",
              label: `Undo · ${formatCountdown(Date.parse(action.undoExpiresAt) - now)}`,
            },
            activity,
          ],
        };
      }
      const closedAt = action?.undoExpiresAt ? formatClock(action.undoExpiresAt) : "—";
      return {
        note: {
          tone: "success",
          text: automatic
            ? `The undo window closed at ${closedAt}. Restart from ${restartFrom} when ${gpus} are available.`
            : `The held GPUs were released at ${closedAt}. Restart from ${restartFrom} when ${gpus} are available.`,
        },
        actions: [
          close("Done", true),
          {
            kind: "link",
            label: action?.withoutSnapshot ? "Restart" : "Restart from snapshot",
            target: "instances",
            variant: "outline",
          },
          automatic
            ? { kind: "link", label: "Change this rule", target: "guardrails", variant: "ghost" }
            : activity,
        ],
      };
    }
    case "undoing":
      return {
        note: {
          tone: "success",
          text: "Programs are not restored. Reopen notebooks and restart jobs yourself.",
        },
        actions: [{ kind: "working", label: "Restarting" }, close("Close panel")],
      };
    case "undone":
      return {
        note: {
          tone: "success",
          text: "Programs were not restored. Reopen notebooks and restart jobs yourself.",
        },
        actions: [
          close("Done", true),
          { kind: "link", label: "View cluster", target: "instances", variant: "outline" },
          activity,
        ],
      };
    case "failed":
      return failedFooter(input, facts);
    case "cancelled": {
      const reason = input.insight.resolvedReason;
      if (reason === "stopped-by-other") {
        return {
          note: { tone: "success", text: "Guardian changed nothing. The finding is now closed." },
          actions: [close("Close", true), activity],
        };
      }
      return {
        note: {
          tone: "success",
          text:
            reason === "became-busy"
              ? `Nothing was changed. Guardian keeps watching this ${facts.machineCount === 1 ? "machine" : "cluster"}.`
              : "Nothing was changed. Guardian keeps watching.",
        },
        actions: [
          close("Close", true),
          reason === "became-busy"
            ? {
                kind: "link",
                label: facts.machineCount === 1 ? "View instance" : "View cluster",
                target: "instances",
                variant: "ghost",
              }
            : activity,
        ],
      };
    }
    default:
      return { note: null, actions: [close("Close"), activity] };
  }
}
