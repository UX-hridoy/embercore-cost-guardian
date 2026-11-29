/**
 * The whole review panel as plain data: every word and figure, decided
 * from the finding, its action and the clock. The components only draw it.
 */
import type { StoppedOutside, StoppedVia } from "@/api";
import type { MetricStripItem } from "@/components/guardian/metric-strip/metric-strip";

import { formatClock, formatDate, formatFirstName, formatPercent } from "../../shared/format";
import { reviewChanges, type ChangesView } from "./review-changes";
import { reviewEvidence, type EvidenceView, type NoteView } from "./review-evidence";
import { reviewFooter, type FooterView } from "./review-footer";
import { isAutomatic, reviewHeader, reviewMetrics, type ReviewHeader } from "./review-header";
import {
  gpuSinceLastActivity,
  gpusPhrase,
  resourceFacts,
  type ResourceFacts,
  type ReviewInput,
} from "./review-input";
import { reviewPhase, type ReviewPhase } from "./review-phase";
import { reviewSteps, type StepsView } from "./review-steps";

export type ReviewView = {
  phase: ReviewPhase;
  facts: ResourceFacts;
  header: ReviewHeader;
  metrics: MetricStripItem[];
  /** The signals: before acting, and for findings with nothing to act on. */
  evidence: EvidenceView | null;
  /** The steps come before the facts once the action has started (02.2), after them before. */
  steps: StepsView | null;
  stepsFirst: boolean;
  /**
   * The note under the steps: "Why nobody was asked" after an automatic
   * stop (02.8), the error of a failed step (02.16, 02.18, 02.19), or what
   * changed when the re-check called the action off (02.14, 02.15).
   */
  stepsNote: NoteView | null;
  changes: ChangesView | null;
  footer: FooterView;
  /** What the undo toast calls the stop: "3 H100s stopped". */
  stoppedTitle: string;
};

const SHOWS_EVIDENCE: readonly ReviewPhase[] = ["proposal", "watching", "commitment", "closed"];
const STEPS_FIRST: readonly ReviewPhase[] = [
  "running",
  "done",
  "undoing",
  "undone",
  "failed",
  "cancelled",
];

function automaticNote(input: ReviewInput): NoteView | null {
  if (!isAutomatic(input.action)) return null;
  const highOnly = input.autonomy?.conditions.highConfidenceOnly ?? true;
  const conditions = `It applies to ${highOnly ? "high confidence only" : "any confidence but low"}, never to protected resources.`;
  const rule = input.automaticRule;
  return {
    tone: "info",
    label: "Why nobody was asked",
    message: rule
      ? `${formatFirstName(rule.by)} switched “Stop idle GPUs” to Automatic on ${formatDate(rule.at)}. ${conditions}`
      : `“Stop idle GPUs” is set to Automatic. ${conditions}`,
  };
}

/** Where a teammate stopped it, as 02.15 says it. */
const STOPPED_VIA: Record<StoppedVia, string> = {
  "instances-page": "from the Instances page",
  api: "through the API",
  console: "from the console",
};

/** "Stopped from the Instances page at 08:07, with a snapshot." (02.15) */
export function stoppedOutsideNote(stopped: StoppedOutside): string {
  const snapshot = stopped.withSnapshot ? "with a snapshot" : "without a snapshot";
  return `Stopped ${STOPPED_VIA[stopped.via]} at ${formatClock(stopped.at)}, ${snapshot}.`;
}

/** What the re-check found, in the "What changed" note (02.14, 02.15). */
function recheckNote(input: ReviewInput): NoteView | null {
  const { insight, latest } = input;
  const at = latest?.lastActivityAt;
  const by = latest?.lastActivityBy;
  if (insight.resolvedReason === "became-busy") {
    if (!at) return null;
    const gpu = gpuSinceLastActivity(latest);
    const machine = input.instances.find((instance) => instance.id === insight.resourceIds[0]);
    const job = machine?.jobState === "running" && by ? ` A new job was started by ${by}.` : "";
    const rose =
      gpu !== null
        ? `GPU use rose to ${formatPercent(gpu)} at ${formatClock(at)}.`
        : `It started working again at ${formatClock(at)}.`;
    return { tone: "warning", label: "What changed", message: `${rose}${job}` };
  }
  if (insight.resolvedReason === "stopped-by-other" && insight.stoppedOutside) {
    return {
      tone: "info",
      label: "What changed",
      message: stoppedOutsideNote(insight.stoppedOutside),
    };
  }
  if (insight.resolvedReason === "stopped-by-other" && at) {
    return {
      tone: "info",
      label: "What changed",
      message: by
        ? `Stopped at ${formatClock(at)} by ${by}, outside Guardian.`
        : `Stopped at ${formatClock(at)}, outside Guardian.`,
    };
  }
  return null;
}

/** The note under the steps for each phase, or null. */
function stepsNote(input: ReviewInput, phase: ReviewPhase): NoteView | null {
  if (phase === "done") return automaticNote(input);
  if (phase === "failed" && input.action?.error) {
    return { tone: "danger", label: "Error", message: input.action.error };
  }
  if (phase === "cancelled") return recheckNote(input);
  return null;
}

/** The panel's view, or null when the finding's machines are not known (shown as not found). */
export function reviewView(input: ReviewInput): ReviewView | null {
  const facts = resourceFacts(input);
  if (!facts) return null;
  const phase = reviewPhase(input.insight, input.action);
  return {
    phase,
    facts,
    header: reviewHeader(input, facts, phase),
    metrics: reviewMetrics(input, facts, phase),
    evidence: SHOWS_EVIDENCE.includes(phase) ? reviewEvidence(input, facts) : null,
    steps: reviewSteps(input.action, phase, input.insight.resolvedReason),
    stepsFirst: STEPS_FIRST.includes(phase),
    stepsNote: stepsNote(input, phase),
    changes: reviewChanges(input, facts, phase),
    footer: reviewFooter(input, facts, phase),
    stoppedTitle: `${gpusPhrase(facts)} stopped`,
  };
}
