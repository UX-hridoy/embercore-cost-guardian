/**
 * The whole review panel as plain data: every word and figure, decided
 * from the finding, its action and the clock. The components only draw it.
 */
import type { MetricStripItem } from "@/components/guardian/metric-strip/metric-strip";

import { formatFirstName, formatDate } from "../../shared/format";
import { reviewChanges, type ChangesView } from "./review-changes";
import { reviewEvidence, type EvidenceView, type NoteView } from "./review-evidence";
import { reviewFooter, type FooterView } from "./review-footer";
import { isAutomatic, reviewHeader, reviewMetrics, type ReviewHeader } from "./review-header";
import { gpusPhrase, resourceFacts, type ResourceFacts, type ReviewInput } from "./review-input";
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
  /** "Why nobody was asked" after an automatic stop (02.8). */
  automaticNote: NoteView | null;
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
    steps: reviewSteps(input.action, phase),
    stepsFirst: STEPS_FIRST.includes(phase),
    automaticNote: phase === "done" ? automaticNote(input) : null,
    changes: reviewChanges(input, facts, phase),
    footer: reviewFooter(input, facts, phase),
    stoppedTitle: `${gpusPhrase(facts)} stopped`,
  };
}
