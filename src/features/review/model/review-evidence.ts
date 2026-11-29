/**
 * "Why Guardian thinks it is idle": the five signals with their 48-hour
 * sparklines, the line under them, and the notes that go with them
 * (medium confidence, limited signals, nothing proposed).
 */
import { agreeingSignals, type Evidence, type InstanceMetric, type ResourceReading } from "@/api";
import type { EvidenceState } from "@/components/guardian/evidence-row/evidence-row";

import {
  formatAge,
  formatClock,
  formatDayTime,
  formatFirstName,
  formatGigabytes,
  formatMegabytesPerSecond,
  formatPercent,
  formatRelative,
  formatWeekday,
} from "../../shared/format";
import type { ResourceFacts, ReviewInput } from "./review-input";

export type EvidenceRowView = {
  signal: Evidence["signal"];
  name: string;
  state: EvidenceState;
  now: string;
  rule: string;
  /** The 18 readings of its sparkline; undefined for a signal with no trend (last activity). */
  values?: number[];
  max?: number;
  splitAt?: number;
};

export type NoteView = { tone: "warning" | "info" | "danger"; label: string; message: string };

export type EvidenceView = {
  /** "5 of 5 signals agree", "4 of 4 readable signals agree". */
  agreement: string;
  rows: EvidenceRowView[];
  /** The line under the list when every signal agrees, or null. */
  summary: string | null;
  /** A boxed note under the list, or null. */
  note: NoteView | null;
};

const NAMES: Record<Evidence["signal"], string> = {
  "gpu-utilization": "GPU use",
  vram: "GPU memory",
  cpu: "CPU",
  network: "Network",
  "last-activity": "Last activity",
};

/** The reading behind each signal's sparkline, and the top of its scale. */
const SERIES: Partial<
  Record<Evidence["signal"], { pick: (r: ResourceReading) => number | null; max?: number }>
> = {
  "gpu-utilization": { pick: (r) => r.gpuUtilization, max: 100 },
  vram: { pick: (r) => r.vramUsedPercent, max: 100 },
  cpu: { pick: (r) => r.cpuUtilization, max: 100 },
  network: { pick: (r) => r.networkMBps },
};

/** What a signal that disagrees may mean, for the "Check first" note (A2). */
const MAY_MEAN: Record<Evidence["signal"], string> = {
  "gpu-utilization": "The GPU is still doing some work.",
  vram: "GPU memory is still changing, so something may still be loaded.",
  cpu: "Something may still be running on the CPU.",
  network: "Something may still be uploading or downloading.",
  "last-activity": "Someone used it recently.",
};

/** Why Guardian proposes nothing on a blocked finding (agent-behavior.md, section 4). */
const BLOCKED: Record<NonNullable<ReviewInput["insight"]["blockedBy"]>, string> = {
  protected: "Protected. Guardian will not act.",
  serving: "Serving endpoint. Low traffic is normal.",
  "job-queued": "A job is queued on it. Guardian waits for the job.",
  "recent-activity": "Someone was active on it in the last 30 minutes.",
  "partial-cluster": "Only some machines of a running job are quiet.",
  "just-started": "It started less than 30 minutes ago. Guardian checks it stays idle first.",
  "stale-data": "The data is too old to judge. Guardian waits for fresh data.",
};

function nowText(signal: Evidence, now: number): string {
  if (signal.passes === null) return "Unavailable";
  switch (signal.signal) {
    case "gpu-utilization":
    case "cpu":
      return signal.value === null ? "—" : formatPercent(signal.value);
    case "vram":
      return signal.value === null
        ? "—"
        : `${formatGigabytes(signal.value)}, ${signal.passes ? "flat" : "changing"}`;
    case "network":
      return signal.value === null ? "—" : formatMegabytesPerSecond(signal.value);
    case "last-activity":
      return signal.at ? formatRelative(signal.at, now, "short") : "—";
  }
}

function ruleText(signal: Evidence): string {
  if (signal.passes === null) return "needs the helper";
  const t = signal.threshold;
  switch (signal.signal) {
    case "gpu-utilization":
    case "cpu":
      return `under ${t}%`;
    case "vram":
      return "not changing";
    case "network":
      return `under ${t} MB/s`;
    case "last-activity":
      return `over ${t} h ago`;
  }
}

function rowState(signal: Evidence, lowConfidence: boolean): EvidenceState {
  if (signal.passes === null) return "unavailable";
  if (signal.passes) return "idle";
  return lowConfidence ? "busy" : "not-idle";
}

/**
 * The top of a sparkline with no fixed scale (network): the largest
 * reading, but never below the idle rule's number, so a flat quiet line
 * stays low instead of filling the ticks.
 */
function scaleTop(values: readonly number[], threshold: number | null): number {
  const finite = values.filter(Number.isFinite);
  return Math.max(threshold ?? 0, ...finite);
}

/** The position of the first reading at or after the moment the resource went idle. */
function splitIndex(readings: readonly ResourceReading[], idleSince: string | null) {
  if (!idleSince) return undefined;
  const at = Date.parse(idleSince);
  const index = readings.findIndex((reading) => Date.parse(reading.timestamp) >= at);
  return index === -1 ? readings.length : index;
}

export function reviewEvidence(input: ReviewInput, facts: ResourceFacts): EvidenceView {
  const { insight, now } = input;
  const readings = input.readings?.readings ?? [];
  const low = insight.confidence === "low";
  const rows = insight.evidence.map((signal): EvidenceRowView => {
    const series = SERIES[signal.signal];
    // A missing reading is drawn as a gap.
    const values = series ? readings.map((reading) => series.pick(reading) ?? Number.NaN) : [];
    return {
      signal: signal.signal,
      name: NAMES[signal.signal],
      state: rowState(signal, low),
      now: nowText(signal, now),
      rule: ruleText(signal),
      ...(series && readings.length
        ? {
            values,
            max: series.max ?? scaleTop(values, signal.threshold),
            splitAt: splitIndex(readings, insight.idleSince),
          }
        : {}),
    };
  });

  const agreeing = agreeingSignals(insight);
  const readable = insight.evidence.filter((signal) => signal.passes !== null).length;
  const agreement = insight.limitedSignals
    ? `${agreeing} of ${readable} readable signals agree`
    : `${agreeing} of ${insight.evidence.length} signals agree`;

  const allAgree = agreeing === insight.evidence.length && insight.evidence.length > 0;
  const lastActivity = insight.evidence.find((signal) => signal.signal === "last-activity")?.at;
  const summary =
    allAgree && insight.idleSince
      ? `All five have agreed for ${formatAge(now - Date.parse(insight.idleSince))}.${
          lastActivity ? ` ${lastActivitySentence(lastActivity, input.latest)}` : ""
        }`
      : null;

  return { agreement, rows, summary, note: evidenceNote(input, facts) };
}

/** What each kind of last activity is called in a sentence. */
const ACTIVITY_NOUN: Record<NonNullable<InstanceMetric["lastActivityKind"]>, string> = {
  "api-call": "API call",
  login: "login",
  notebook: "notebook run",
};

/**
 * "The last API call came from maya@acme.ai on Sunday at 08:12." when the
 * machine's newest reading says what the activity was and who it came from
 * (contract section 2); otherwise "The last activity was on Sunday at 08:12."
 */
function lastActivitySentence(at: string, latest: InstanceMetric | null): string {
  const when = `on ${formatWeekday(at)} at ${formatClock(at)}`;
  // Only when the reading describes this same activity.
  const same =
    latest?.lastActivityAt != null && Date.parse(latest.lastActivityAt) === Date.parse(at);
  const kind = same ? latest?.lastActivityKind : null;
  const by = same ? latest?.lastActivityBy : null;
  return kind && by
    ? `The last ${ACTIVITY_NOUN[kind]} came from ${by} ${when}.`
    : `The last activity was ${when}.`;
}

/** The boxed note under the signals, if this finding needs one. */
function evidenceNote(input: ReviewInput, facts: ResourceFacts): NoteView | null {
  const { insight } = input;
  if (insight.limitedSignals) {
    return {
      tone: "warning",
      label: "Limited signals",
      message:
        "This machine uses a custom image without Embercore’s helper, so Guardian can’t see logins. Confidence is capped at Medium.",
    };
  }
  if (insight.status === "snoozed" && insight.snoozedUntil) {
    return {
      tone: "info",
      label: "Snoozed",
      message: `Hidden until ${formatDayTime(insight.snoozedUntil)}. Guardian checks it again then.`,
    };
  }
  if (insight.confidence === "low") {
    return {
      tone: "info",
      label: "No action proposed",
      message: "Probably preparing or downloading data. Guardian keeps watching.",
    };
  }
  if (insight.blockedBy) {
    return { tone: "info", label: "No action proposed", message: BLOCKED[insight.blockedBy] };
  }
  const disagreeing = insight.evidence.find((signal) => signal.passes === false);
  if (insight.confidence === "medium" && disagreeing && insight.proposedActionId) {
    return {
      tone: "warning",
      label: "Check first",
      message: `${MAY_MEAN[disagreeing.signal]} Ask ${formatFirstName(facts.owner)} before you stop it.`,
    };
  }
  return null;
}
