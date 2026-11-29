/**
 * The facts lists of the review panel: "What will change" before a stop,
 * "What is changing" and "What changed" during and after it, "What comes
 * back" for an undo, and "What you can do" for unused reserved capacity.
 * Every stop says what is not kept (agent-behavior.md, section 6).
 */
import type { KeyValueIcon } from "@/components/guardian/key-value-row/key-value-row";

import { formatFirstName, formatGigabytes, formatRate, formatUpTo } from "../../shared/format";
import { otherRunningResources, type ResourceFacts, type ReviewInput } from "./review-input";
import type { ReviewPhase } from "./review-phase";
import { failureKind } from "./review-header";
import type { NoteView } from "./review-evidence";

export type ChangeRow = { icon: KeyValueIcon; label: string; value: string; amount?: string };

export type ChangesView = {
  heading: string;
  rows: ChangeRow[];
  /** A warning under the list: the scratch disk (B7), spot capacity (B14). */
  notes: NoteView[];
};

const PROGRAMS_LOST = "Programs running in memory. They start fresh after a restart";

/** "3 × H100 in training-cluster-2". */
const stopsWhat = (facts: ResourceFacts) =>
  `${facts.gpuCount} × ${facts.gpuModel} in ${facts.name}`;

/** What a stop does not keep, from the action's own list. */
function notKept(lost: readonly string[]): string {
  if (lost.length <= 1)
    return lost[0] === "Programs running in memory" || !lost[0] ? PROGRAMS_LOST : lost[0];
  return lost.join(", and ");
}

/** "finetune-llama-70b, prod-inference and all other clusters". */
function untouched(input: ReviewInput, facts: ResourceFacts): string | null {
  const others = otherRunningResources(input, facts).map((resource) => resource.name);
  if (!others.length) return null;
  if (others.length <= 2) return others.join(" and ");
  return `${others.slice(0, 2).join(", ")} and all other clusters`;
}

/**
 * The rows of a stop. `notify` adds who is told (B15): before and after a
 * stop, not on a stop that did not happen (02.16 draws none).
 */
function stopRows(
  input: ReviewInput,
  facts: ResourceFacts,
  { done = false, notify = true }: { done?: boolean; notify?: boolean } = {},
): ChangeRow[] {
  const { action, currentUser } = input;
  if (!action) return [];
  const rows: ChangeRow[] = [
    {
      icon: "stop",
      label: "Stops",
      value: stopsWhat(facts),
      amount: formatRate(facts.costPerHour, "hr"),
    },
    action.withoutSnapshot
      ? { icon: "keep", label: "Keeps", value: "The disk stays attached. No snapshot is taken" }
      : {
          icon: "keep",
          label: "Keeps",
          value: `A snapshot of the ${formatGigabytes(action.snapshotSizeGb)} disk. All files are kept`,
          amount: formatRate(action.snapshotStoragePerDay, "day"),
        },
    { icon: "lose", label: "Not kept", value: notKept(action.lostOnStop) },
    {
      icon: "save",
      label: "Saves",
      value: action.withoutSnapshot
        ? "If it stays idle"
        : "If it stays idle, net of snapshot storage",
      amount: formatUpTo(action.savingsPerDay),
    },
  ];
  const left = untouched(input, facts);
  if (left) rows.push({ icon: "lock", label: "Untouched", value: left });
  // The owner is told when a stop completes, if it is someone else (B15).
  if (notify && action.notifies !== currentUser) {
    rows.push({
      icon: "info",
      label: done ? "Notified" : "Notifies",
      value: done
        ? `${formatFirstName(action.notifies)} (${action.notifies}), when the stop was done`
        : `${formatFirstName(action.notifies)} (${action.notifies}), when the stop is done`,
    });
  }
  return rows;
}

function stopNotes(input: ReviewInput, facts: ResourceFacts): NoteView[] {
  const notes: NoteView[] = [];
  if (facts.scratchDiskGb > 0) {
    notes.push({
      tone: "warning",
      label: "Scratch disk will be erased",
      message: `${formatGigabytes(facts.scratchDiskGb)} sits on the temporary disk, which a snapshot does not cover. Copy what you need first.`,
    });
  }
  if (facts.capacity === "spot") {
    notes.push({
      tone: "warning",
      label: "Spot capacity",
      message: "Spot price may be different when you restart.",
    });
  }
  return notes;
}

/** "What comes back" for an undo (02.5, 02.6, 02.19). */
function comesBack(facts: ResourceFacts): ChangesView {
  return {
    heading: "What comes back",
    rows: [
      {
        icon: "restart",
        label: "Restarts",
        value: stopsWhat(facts),
        amount: formatRate(facts.costPerHour, "hr"),
      },
      { icon: "keep", label: "From", value: "The same disk and the same GPUs" },
      { icon: "lose", label: "Not kept", value: PROGRAMS_LOST },
    ],
    notes: [],
  };
}

/**
 * After a failed step: what a retry would change (02.16), where things
 * stand when the stop failed after a good snapshot (02.18), or what the
 * restart brings back (02.19).
 */
function failedChanges(input: ReviewInput, facts: ResourceFacts): ChangesView | null {
  const { action } = input;
  switch (failureKind(action)) {
    case "undo":
      return comesBack(facts);
    case "stop":
      return {
        heading: "Where things stand",
        rows: [
          {
            icon: "stop",
            label: "Running",
            value: stopsWhat(facts),
            amount: formatRate(facts.costPerHour, "hr"),
          },
          ...(action && !action.withoutSnapshot
            ? [
                {
                  icon: "keep" as const,
                  label: "Saved",
                  value: `A snapshot of the ${formatGigabytes(action.snapshotSizeGb)} disk`,
                  amount: formatRate(action.snapshotStoragePerDay, "day"),
                },
              ]
            : []),
        ],
        notes: [],
      };
    default:
      return {
        heading: "What would change",
        rows: stopRows(input, facts, { notify: false }),
        notes: [],
      };
  }
}

/** The facts list for each phase, or null when the phase has none. */
export function reviewChanges(
  input: ReviewInput,
  facts: ResourceFacts,
  phase: ReviewPhase,
): ChangesView | null {
  switch (phase) {
    case "proposal":
      return {
        heading: "What will change",
        rows: stopRows(input, facts),
        notes: stopNotes(input, facts),
      };
    case "running":
      return { heading: "What is changing", rows: stopRows(input, facts), notes: [] };
    case "done":
      return {
        heading: "What changed",
        rows: stopRows(input, facts, { done: true }),
        notes: [],
      };
    case "failed":
      return failedChanges(input, facts);
    case "undoing":
    case "undone":
      return comesBack(facts);
    case "commitment": {
      const queued = input.instances.find(
        (instance) =>
          instance.jobState === "queued" && !input.insight.resourceIds.includes(instance.id),
      );
      return {
        heading: "What you can do",
        rows: [
          {
            icon: "restart",
            label: "Use it",
            value: queued
              ? `Move a waiting job here. ${queued.name} is queued`
              : "Move a waiting job here",
          },
          {
            icon: "restart",
            label: "Release",
            value: "End the reservation early, if your contract allows",
          },
          {
            icon: "lock",
            label: "Guardian",
            value: "Will not stop it, because nothing would be saved",
          },
        ],
        notes: [],
      };
    }
    default:
      return null;
  }
}
