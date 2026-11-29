/**
 * Builders for budget findings and the graceful job stop they propose
 * (edge cases C3 to C6; screens 03.1 to 03.4).
 */
import type { Action, Insight } from "../../schemas";
import { gracefulStopPlan } from "../agent";
import { hourlyCost, roundToCent } from "../billing";
import type { ActionRecord, InsightRecord, InstanceRecord, MockState } from "../state";
import { actionRecord } from "./findings";

const iso = (time: number) => new Date(time).toISOString();

/** The parts of a budget finding a scenario writes. */
export type BudgetFindingSpec = {
  id: string;
  headline: string;
  /** What the forecast is based on: "Based on 4 clusters at $31.20/hour". */
  confidenceReason: string;
  detectedAt: number;
  status?: Insight["status"];
  resolvedReason?: string | null;
  proposedActionId?: string | null;
  /** For a finding closed by raising the budget: the limit before, in dollars. */
  limitBefore?: number | null;
  /** When it closed, for a resolved or dismissed one. Left out: still open. */
  closedAt?: number | null;
};

/** A budget-forecast finding. It has no confidence level: a forecast is arithmetic. */
export function budgetFinding(spec: BudgetFindingSpec): InsightRecord {
  return {
    insight: {
      id: spec.id,
      type: "budget-forecast",
      status: spec.status ?? "open",
      resourceIds: ["bud_01"],
      headline: spec.headline,
      confidence: null,
      confidenceReason: spec.confidenceReason,
      blockedBy: null,
      limitedSignals: false,
      mutedUntil: null,
      resolvedReason: spec.resolvedReason ?? null,
      evidence: [],
      costSoFar: 0,
      savingsPerDay: 0,
      idleSince: null,
      proposedActionId: spec.proposedActionId ?? null,
      detectedAt: iso(spec.detectedAt),
      snoozedUntil: null,
      dismissReason: null,
      limitBefore: spec.limitBefore ?? null,
      stoppedOutside: null,
      closedAt: spec.closedAt == null ? null : iso(spec.closedAt),
    },
    costAtStart: 0,
    accrues: false,
  };
}

/**
 * A graceful stop of the most expensive unprotected job, proposed by a
 * budget finding (C4). Without a known checkpoint it still proposes, and
 * says what is lost (C5).
 */
export function gracefulStopProposal(spec: {
  id: string;
  insightId: string;
  machines: InstanceRecord[];
  triggerSpend: number;
}): ActionRecord {
  const facts = spec.machines.map((machine) => machine.instance);
  const gpus = facts.reduce((sum, instance) => sum + instance.gpuCount, 0);
  const savingsPerDay = roundToCent(
    spec.machines.reduce((sum, machine) => sum + hourlyCost(machine), 0) * 24,
  );
  const checkpointKnown = facts.every((instance) => instance.checkpointPath !== null);
  const action: Action = {
    id: spec.id,
    insightId: spec.insightId,
    type: "graceful-stop-job",
    status: "proposed",
    restartable: true,
    lostOnStop: [
      checkpointKnown ? "Work since that checkpoint" : "Work since the job’s own last save",
    ],
    notifies: facts[0]?.owner ?? "ops@acme.ai",
    impact: `Stops ${gpus} GPUs · ${
      checkpointKnown ? "resumes from its last checkpoint" : "no save point found"
    } · saves up to $${savingsPerDay.toFixed(2)}/day`,
    savingsPerDay,
    snapshotStoragePerDay: 0,
    snapshotSizeGb: 0,
    steps: [],
    undoSteps: [],
    trigger: { atSpend: spec.triggerSpend },
    targetResourceId: facts[0] ? (facts[0].clusterId ?? facts[0].id) : null,
    attempt: 1,
    withoutSnapshot: false,
    approvedBy: null,
    executedAt: null,
    undoExpiresAt: null,
    error: null,
  };
  return actionRecord(
    action,
    facts.map((instance) => instance.id),
    gracefulStopPlan(spec.triggerSpend),
  );
}

/** The machines of finetune-llama-70b, the most expensive unprotected job on Monday. */
export const PAUSE_TARGET_IDS = ["inst_9b10", "inst_9b11", "inst_9b12", "inst_9b13"];

/**
 * Attaches the budget rule to a state's budget finding: a graceful stop of
 * the pause target when spend reaches `triggerSpend` (screen 03.1). The
 * finding's own log row ("Forecast: …") links to it; the proposal has no
 * row of its own (screen 05.1).
 */
export function proposeBudgetStop(
  state: MockState,
  options: { insightId: string; actionId: string; triggerSpend: number },
): void {
  const finding = state.insights.get(options.insightId);
  const machines = PAUSE_TARGET_IDS.flatMap((id) => state.instances.get(id) ?? []);
  if (!finding || machines.length === 0)
    throw new Error("The budget finding or its target is missing.");
  const record = gracefulStopProposal({
    id: options.actionId,
    insightId: options.insightId,
    machines,
    triggerSpend: options.triggerSpend,
  });
  state.actions.set(record.action.id, record);
  finding.insight = { ...finding.insight, proposedActionId: record.action.id };
  for (const event of state.activity) {
    if (event.refs.insightId === options.insightId && event.kind === "insight-created") {
      event.refs = { ...event.refs, actionId: record.action.id };
    }
  }
}
