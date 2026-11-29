/**
 * The findings table's rows (Figma 01.1 "Guardian findings", 01.8
 * Watching, 01.9 Done): one per finding, sorted and worded for the table.
 * Each row carries the words of every tab's columns; the table picks the
 * columns of the tab it shows.
 */
import { agreeingSignals, hasBudgetLimit, amountLeft, type Insight } from "@/api";

import {
  NO_VALUE,
  formatClock,
  formatCount,
  formatDate,
  formatDayTime,
  formatFirstName,
  formatMoney,
  formatRate,
  formatRelative,
  formatUpTo,
  formatWholeMoney,
} from "../../shared/format";
import type { DashboardData } from "./dashboard-data";
import { runningResources } from "./fleet";

/** What the findings table needs: the findings and the facts their words come from. */
export type FindingsData = Pick<
  DashboardData,
  "insights" | "instances" | "budget" | "settingChanges" | "project" | "status" | "now"
>;

/** The three tabs a finding can sit under. */
export type FindingGroup = "needs-you" | "watching" | "done";

/** A tab of the table: every finding, or one group. */
export type FindingTab = "all" | FindingGroup;

/** The icons a badge in the table can carry; the columns map them to lucide icons. */
export type BadgeIcon =
  | "protected"
  | "serving"
  | "queued"
  | "part-of-job"
  | "active"
  | "restarted"
  | "stale"
  | "snoozed"
  | "stopped"
  | "automatic"
  | "resolved"
  | "became-busy"
  | "muted"
  | "dismissed";

export type FindingBadge = { label: string; icon: BadgeIcon };

export type FindingRowView = {
  id: string;
  title: string;
  resource: string;
  type: "Idle" | "Budget" | "Reserved" | "Storage";
  /** A counted level drawn as ticks, or a word in a badge ("Forecast", "By Sam"). */
  confidence: { kind: "level"; signals: number; label: string } | { kind: "badge"; label: string };
  group: FindingGroup;
  atStake: string;
  saves: string;
  /** Watching: why Guardian will not act ("Protected", "Job queued"). */
  why: FindingBadge | null;
  /** Watching: what Guardian will do instead ("Never act", "Check again at 09:00"). */
  will: string;
  /**
   * Done: how it ended. A completed stop says "Stopped" or "Automatic"
   * depending on who approved it, which only its action knows: then
   * `outcome` is null and `stopActionId` names the action to read.
   */
  outcome: FindingBadge | null;
  stopActionId: string | null;
  /** Done: what it brought ("$41.80 / day", "Until 1 Dec"). */
  result: string;
  /** True when the row's action is Review (a proposal waits); otherwise the row menu. */
  canReview: boolean;
  /** Money at stake, for sorting: highest first. */
  sortAmount: number;
  detectedAt: number;
  /** Done: when it closed, for sorting newest first. null for open and watched rows. */
  closedAt: number | null;
};

const GROUP_ORDER: Record<FindingGroup, number> = { "needs-you": 0, watching: 1, done: 2 };

/** Which tab a finding belongs to. Snoozed findings wait under Watching. */
export function findingGroup(insight: Insight): FindingGroup {
  if (insight.status === "open") return "needs-you";
  if (insight.status === "watching" || insight.status === "snoozed") return "watching";
  return "done";
}

const typeWord: Record<Insight["type"], FindingRowView["type"]> = {
  idle: "Idle",
  "budget-forecast": "Budget",
  "unused-commitment": "Reserved",
  "idle-storage": "Storage",
};

const capitalize = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/**
 * Every finding as a row: Needs you, then Watching, then Done (decision
 * 72). Needs you and Watching put the most money at stake first (the
 * newest first on a tie); Done is a record, so the latest to close comes
 * first.
 */
export function findingRows(data: FindingsData): FindingRowView[] {
  return data.insights
    .map((insight) => findingRow(insight, data))
    .sort((a, b) => GROUP_ORDER[a.group] - GROUP_ORDER[b.group] || withinGroup(a, b));
}

/** The order inside one group: newest closed first in Done, otherwise money first. */
function withinGroup(a: FindingRowView, b: FindingRowView): number {
  if (a.group === "done") {
    return (b.closedAt ?? 0) - (a.closedAt ?? 0) || b.detectedAt - a.detectedAt;
  }
  return b.sortAmount - a.sortAmount || b.detectedAt - a.detectedAt;
}

/** The rows of one tab. */
export function rowsForTab(rows: readonly FindingRowView[], tab: FindingTab): FindingRowView[] {
  return tab === "all" ? [...rows] : rows.filter((row) => row.group === tab);
}

function findingRow(insight: Insight, data: FindingsData): FindingRowView {
  const group = findingGroup(insight);
  const isBudget = insight.type === "budget-forecast";
  const completedStop = group === "done" && insight.resolvedReason === "stopped";
  return {
    id: insight.id,
    title: insight.headline,
    resource: isBudget ? data.project : resourceName(insight, data),
    type: typeWord[insight.type],
    confidence: confidenceCell(insight, data),
    group,
    atStake: atStake(insight, group, data),
    saves: saves(insight, group, data),
    why: group === "watching" ? whyBadge(insight) : null,
    will: group === "watching" ? guardianWill(insight, data) : "",
    outcome: group === "done" && !completedStop ? outcomeBadge(insight) : null,
    stopActionId: completedStop ? insight.proposedActionId : null,
    result: group === "done" ? result(insight) : "",
    canReview: group === "needs-you" && insight.proposedActionId !== null,
    sortAmount: insight.costSoFar,
    detectedAt: Date.parse(insight.detectedAt),
    closedAt: insight.closedAt === null ? null : Date.parse(insight.closedAt),
  };
}

function resourceName(insight: Insight, data: FindingsData): string {
  const machine = data.instances.find((instance) => instance.id === insight.resourceIds[0]);
  return machine?.name ?? insight.resourceIds[0] ?? NO_VALUE;
}

/** Who closed a budget finding by hand, from the activity log: "By Sam". */
function closedBy(insight: Insight, data: FindingsData): string | null {
  const actor = data.settingChanges.find(
    (event) => event.refs.insightId === insight.id && event.actor.includes("@"),
  )?.actor;
  return actor ? `By ${formatFirstName(actor)}` : null;
}

function confidenceCell(insight: Insight, data: FindingsData): FindingRowView["confidence"] {
  if (insight.confidence === null) {
    return { kind: "badge", label: closedBy(insight, data) ?? "Forecast" };
  }
  return {
    kind: "level",
    signals: agreeingSignals(insight),
    label: capitalize(insight.confidence),
  };
}

function atStake(insight: Insight, group: FindingGroup, data: FindingsData): string {
  if (insight.type === "budget-forecast") {
    if (group === "needs-you" && hasBudgetLimit(data.budget)) {
      return `${formatMoney(amountLeft(data.budget))} left`;
    }
    // 01.9: a budget raise remembers the limit it replaced.
    if (insight.limitBefore !== null) return `${formatWholeMoney(insight.limitBefore)} limit`;
    return NO_VALUE;
  }
  if (insight.status === "muted" || insight.status === "dismissed") return "Not counted";
  // Watching: only waste Guardian counts (01.8: the protected idle cluster's $18.60).
  if (group === "watching" && insight.costSoFar <= 0) return "Not counted";
  return formatMoney(insight.costSoFar);
}

function saves(insight: Insight, group: FindingGroup, data: FindingsData): string {
  if (group === "watching") return "No action proposed";
  if (insight.type === "budget-forecast") {
    if (group === "needs-you" && insight.proposedActionId && hasBudgetLimit(data.budget)) {
      return `Stays under ${formatWholeMoney(data.budget.limit)}`;
    }
    return group === "done" ? "No action needed" : "No action proposed";
  }
  if (group === "needs-you") {
    return insight.proposedActionId
      ? formatUpTo(insight.savingsPerDay, "day", { spaced: true })
      : "No action proposed";
  }
  return insight.resolvedReason === "stopped"
    ? formatRate(insight.savingsPerDay, "day", { spaced: true })
    : "No action needed";
}

/** 01.8 "Why": the reason Guardian will not act, one badge per blocker. */
function whyBadge(insight: Insight): FindingBadge {
  if (insight.status === "snoozed") return { label: "Snoozed", icon: "snoozed" };
  switch (insight.blockedBy) {
    case "protected":
      return { label: "Protected", icon: "protected" };
    case "serving":
      return { label: "Serving", icon: "serving" };
    case "job-queued":
      return { label: "Job queued", icon: "queued" };
    case "partial-cluster":
      return { label: "Part of a job", icon: "part-of-job" };
    case "recent-activity":
      return { label: "Still active", icon: "active" };
    case "just-started":
      return { label: "Just restarted", icon: "restarted" };
    case "stale-data":
      return { label: "Data is old", icon: "stale" };
    case null:
      return insight.confidence === "low"
        ? { label: "Low confidence", icon: "active" }
        : { label: "Checking", icon: "active" };
  }
}

/**
 * 01.8 "Guardian will": one short phrase per reason (Content annotation:
 * Never act, Keep watching, Check again at a time, Wait for the job).
 */
function guardianWill(insight: Insight, data: FindingsData): string {
  if (insight.status === "snoozed" && insight.snoozedUntil) {
    return `Check again ${formatDayTime(insight.snoozedUntil)}`;
  }
  switch (insight.blockedBy) {
    case "protected":
      return "Never act";
    case "job-queued": {
      const ids = new Set(insight.resourceIds);
      const next = data.instances
        .filter((instance) => ids.has(instance.id) && instance.nextJobAt)
        .map((instance) => Date.parse(instance.nextJobAt ?? ""))
        .sort((a, b) => a - b)[0];
      return next === undefined ? "Wait for the job" : `Check again at ${formatClock(next)}`;
    }
    case "partial-cluster":
      return "Wait for the job";
    case "stale-data":
      return "Wait for fresh data";
    case null:
      // Contract section 9: after an undo, once the block ends, it checks it stays idle.
      return insight.confidence === "low" ? "Keep watching" : "Checking it stays idle";
    default:
      return "Keep watching";
  }
}

/** 01.9 "Outcome": how a closed finding ended (a completed stop is decided by its action). */
function outcomeBadge(insight: Insight): FindingBadge {
  if (insight.status === "muted") return { label: "Muted", icon: "muted" };
  if (insight.status === "dismissed") return { label: "Dismissed", icon: "dismissed" };
  if (insight.resolvedReason === "became-busy") return { label: "Resolved", icon: "became-busy" };
  return { label: "Resolved", icon: "resolved" };
}

/** The Outcome badge of a completed stop, once its action says who approved it. */
export function stopOutcome(approvedBy: string | null): FindingBadge {
  return approvedBy === null
    ? { label: "Automatic", icon: "automatic" }
    : { label: "Stopped", icon: "stopped" };
}

/** 01.9 "Result": what a closed finding brought. */
function result(insight: Insight): string {
  if (insight.status === "muted") {
    return insight.mutedUntil ? `Until ${formatDate(insight.mutedUntil)}` : "Muted";
  }
  if (insight.status === "dismissed") return "No action taken";
  if (insight.resolvedReason === "stopped") {
    return formatRate(insight.savingsPerDay, "day", { spaced: true });
  }
  return "No action needed";
}

/** What an empty tab says (State Message in the table). */
export type EmptyMessage = { title: string; detail: string };

/**
 * The empty state of each tab. With no findings at all (first use), every
 * tab says nothing has been found yet (01.2); otherwise each tab says what
 * would appear there (01.4: "Nothing needs you").
 */
export function emptyMessages(data: FindingsData): Record<FindingTab, EmptyMessage> {
  const none = { title: "No findings yet", detail: "What Guardian notices will be listed here." };
  if (data.insights.length === 0) {
    return { all: none, "needs-you": none, watching: none, done: none };
  }
  const gpus = runningResources(data.instances).reduce((sum, r) => sum + r.gpuCount, 0);
  const checked = formatRelative(data.status.lastCheckAt, data.now, "short");
  return {
    all: none,
    "needs-you": {
      title: "Nothing needs you",
      detail: `Guardian checked ${formatCount(gpus, "GPU")} ${checked}.`,
    },
    watching: {
      title: "Nothing to watch",
      detail: "Quiet resources Guardian will not touch are listed here, with the reason.",
    },
    done: {
      title: "Nothing done yet this month",
      detail: "What Guardian stops, and what you dismiss, is listed here.",
    },
  };
}
