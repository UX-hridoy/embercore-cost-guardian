/**
 * The top of the review panel: the status mark, the eyebrow, the headline,
 * the line under it, the meta chips, and the three figures of the strip.
 */
import type { Action, Evidence, Insight } from "@/api";
import type { StatusBadgeTone } from "@/components/guardian/status-badge/status-badge";
import type { MetricStripItem } from "@/components/guardian/metric-strip/metric-strip";

import {
  formatAge,
  formatClock,
  formatCountWord,
  formatCountdown,
  formatDate,
  formatDayTime,
  formatDuration,
  formatFirstName,
  formatMoney,
  formatRate,
  formatWeekday,
} from "../../shared/format";
import { gpusPhrase, stoppedAt, type ResourceFacts, type ReviewInput } from "./review-input";
import type { ReviewPhase } from "./review-phase";

export type ReviewHeader = {
  tone: StatusBadgeTone;
  eyebrow: string;
  title: string;
  description: string;
  chips: { owner: string; initial: string; region: string; capacity: string };
};

const MINUTE = 60_000;
const capitalize = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);
/** Whole minutes, as the strip shows a stop's length: "6 min". */
const wholeMinutes = (ms: number) => formatDuration(Math.max(1, Math.round(ms / MINUTE)) * MINUTE);

/** True when this stop was made by Guardian under an automatic rule (D5). */
export const isAutomatic = (action: Action | null) =>
  action !== null && action.approvedBy === null && action.status !== "proposed";

/** True while the undo window of a finished stop is still open. */
export const undoOpen = (action: Action | null, now: number) =>
  action?.undoExpiresAt != null && Date.parse(action.undoExpiresAt) > now;

/** How a signal that disagrees is described in the line under the headline (02.9). */
const STILL_BUSY: Record<Evidence["signal"], string> = {
  "gpu-utilization": "its GPU is still doing some work",
  vram: "its GPU memory is still changing",
  cpu: "its CPU is still working",
  network: "its network is still moving data",
  "last-activity": "someone used it recently",
};

function findingDescription(input: ReviewInput, facts: ResourceFacts): string {
  const { insight, now } = input;
  const failing = insight.evidence.filter((signal) => signal.passes === false);
  if (insight.type === "unused-commitment" && insight.idleSince) {
    return `${facts.name} has done nothing for ${formatAge(now - Date.parse(insight.idleSince))}. It is prepaid, so stopping it saves nothing.`;
  }
  if (insight.limitedSignals) {
    const unreadable = insight.evidence.filter((signal) => signal.passes === null).length;
    const signals = unreadable === 1 ? "one signal" : `${formatCountWord(unreadable)} signals`;
    return `${facts.name} looks idle, but ${signals} can’t be read on this machine.`;
  }
  if (insight.confidence === "low") {
    const busy = failing.flatMap((signal) =>
      signal.signal === "cpu" ? ["CPU"] : signal.signal === "network" ? ["network"] : [],
    );
    return busy.length
      ? `${facts.name} is using little GPU, but its ${busy.join(" and ")} ${busy.length === 1 ? "is" : "are"} working hard.`
      : insight.confidenceReason;
  }
  const since = insight.idleSince;
  const first = failing[0];
  if (since && first) {
    return `${facts.name} finished its job on ${formatWeekday(since)}, but ${STILL_BUSY[first.signal]}.`;
  }
  return since
    ? `${facts.name} finished its job on ${formatWeekday(since)} at ${formatClock(since)} and has done nothing since.`
    : insight.confidenceReason;
}

function closedDescription(insight: Insight, facts: ResourceFacts): string {
  if (insight.status === "muted" && insight.mutedUntil) {
    return `Muted until ${formatDate(insight.mutedUntil)}. Guardian won’t flag ${facts.name} as idle until then.`;
  }
  if (insight.status === "dismissed") return "Dismissed. Guardian won’t act on this finding.";
  if (insight.resolvedReason === "became-busy") {
    return `${facts.name} became busy on its own. Nothing was changed.`;
  }
  if (insight.resolvedReason === "stopped-by-other") {
    return `${facts.name} was stopped outside Guardian. Nothing else was changed.`;
  }
  return "Resolved. Nothing needs you.";
}

/** The header for each phase. */
export function reviewHeader(
  input: ReviewInput,
  facts: ResourceFacts,
  phase: ReviewPhase,
): ReviewHeader {
  const { insight, action, now } = input;
  const gpus = gpusPhrase(facts);
  const chips = {
    owner: facts.owner,
    initial: formatFirstName(facts.owner).charAt(0),
    region: facts.region,
    capacity: facts.capacity,
  };
  const finding = (tone: StatusBadgeTone, description: string): ReviewHeader => ({
    tone,
    eyebrow: "Idle Watchdog · Finding",
    title: insight.headline,
    description,
    chips,
  });
  const stopped = action ? stoppedAt(action) : null;
  const how = action?.withoutSnapshot ? "without a snapshot" : "after a snapshot";

  switch (phase) {
    case "proposal":
    case "commitment":
      return finding("waste", findingDescription(input, facts));
    case "watching":
      return finding("info", findingDescription(input, facts));
    case "closed":
      return finding(
        insight.status === "resolved" ? "done" : "info",
        closedDescription(insight, facts),
      );
    case "running":
      return {
        tone: "progress",
        eyebrow: "Idle Watchdog · Action in progress",
        title: `Stopping ${facts.gpuCount} idle ${facts.gpuModel}${facts.gpuCount === 1 ? "" : "s"}`,
        description: `Guardian is working on ${facts.name}. You can close this panel; the action keeps going.`,
        chips,
      };
    case "done": {
      const automatic = isAutomatic(action);
      const start = action?.steps[0]?.startedAt;
      return {
        tone: "done",
        eyebrow: automatic ? "Idle Watchdog · Done automatically" : "Idle Watchdog · Done",
        title: automatic ? `${gpus} stopped automatically` : `${gpus} stopped`,
        description: automatic
          ? `Guardian stopped ${facts.name} at ${start ? formatClock(start) : "—"} under your rule. Nobody was asked.`
          : `${facts.name} was stopped at ${stopped ? formatClock(stopped) : "—"} ${how}. ${
              undoOpen(action, now) ? "Billing for it has ended." : "The 10-minute undo has ended."
            }`,
        chips,
      };
    }
    case "undoing":
      return {
        tone: "undo",
        eyebrow: "Idle Watchdog · Undo in progress",
        title: `Restarting ${gpus}`,
        description: `${facts.name} is coming back on the same GPUs. You can close this panel.`,
        chips,
      };
    case "undone": {
      const restarted = action?.undoSteps[1]?.finishedAt;
      return {
        tone: "done",
        eyebrow: "Idle Watchdog · Undone",
        title: `${facts.name} is running again`,
        description: `The ${gpus} restarted on the same GPUs at ${restarted ? formatClock(restarted) : "—"}. Billing has resumed.`,
        chips,
      };
    }
    case "failed": {
      const undoFailed = action?.undoSteps.some((step) => step.status === "failed") ?? false;
      return {
        tone: "failed",
        eyebrow: "Idle Watchdog · Action failed",
        title: undoFailed ? "Couldn’t restart" : "The stop didn’t finish",
        description: action?.error ?? "Something went wrong. Nothing else was changed.",
        chips,
      };
    }
    case "cancelled":
      return {
        tone: "cancelled",
        eyebrow: "Idle Watchdog · Cancelled",
        title: "Nothing was changed",
        description: action?.error ?? "Guardian called the action off before it changed anything.",
        chips,
      };
    case "budget":
      return finding("budget", insight.confidenceReason);
  }
}

/** The three figures of the strip for each phase. */
export function reviewMetrics(
  input: ReviewInput,
  facts: ResourceFacts,
  phase: ReviewPhase,
): MetricStripItem[] {
  const { insight, action, now } = input;
  const confidence = {
    label: "Confidence",
    value: insight.confidence ? capitalize(insight.confidence) : "—",
  };
  const wasted = {
    label: "Wasted so far",
    value: formatMoney(insight.costSoFar),
    tone: "wasted" as const,
  };
  const maxSaving = {
    label: "Max saving / day",
    value: formatMoney(action?.savingsPerDay ?? insight.savingsPerDay),
  };
  const stopped = action ? stoppedAt(action) : null;
  const billingResumes = { label: "Billing resumes", value: formatRate(facts.costPerHour, "hr") };

  switch (phase) {
    case "watching":
      return [
        { label: "Counted as waste", value: formatMoney(insight.costSoFar) },
        { label: "Cost per hour", value: formatMoney(facts.costPerHour) },
        confidence,
      ];
    case "commitment":
      return [
        { label: "Unused so far", value: formatMoney(insight.costSoFar), tone: "wasted" },
        { label: "Stopping saves", value: formatMoney(insight.savingsPerDay) },
        confidence,
      ];
    case "running": {
      const started = action?.steps[0]?.startedAt;
      return [wasted, maxSaving, { label: "Started", value: started ? formatClock(started) : "—" }];
    }
    case "done":
      return [
        { label: "Total wasted", value: formatMoney(insight.costSoFar) },
        maxSaving,
        {
          label: "Undo window",
          value:
            undoOpen(action, now) && action?.undoExpiresAt
              ? formatCountdown(Date.parse(action.undoExpiresAt) - now)
              : "Closed",
        },
      ];
    case "undoing": {
      const asked = action?.undoSteps[0]?.startedAt;
      return [
        {
          label: "Was stopped for",
          value: stopped && asked ? wholeMinutes(Date.parse(asked) - Date.parse(stopped)) : "—",
        },
        billingResumes,
        { label: "Started", value: asked ? formatClock(asked) : "—" },
      ];
    }
    case "undone": {
      const restarted = action?.undoSteps[1]?.finishedAt;
      return [
        {
          label: "Was stopped for",
          value:
            stopped && restarted ? wholeMinutes(Date.parse(restarted) - Date.parse(stopped)) : "—",
        },
        billingResumes,
        { label: "Running since", value: restarted ? formatClock(restarted) : "—" },
      ];
    }
    case "closed":
      return insight.status === "muted" && insight.mutedUntil
        ? [wasted, { label: "Muted until", value: formatDayTime(insight.mutedUntil) }, confidence]
        : [wasted, maxSaving, confidence];
    default:
      return [wasted, maxSaving, confidence];
  }
}
