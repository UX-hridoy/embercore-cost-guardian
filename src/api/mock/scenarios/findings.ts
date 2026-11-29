/**
 * Findings and actions for scenarios. Idle findings are made through the
 * agent's own judgement (`judgeFinding`), so a scenario cannot attach a
 * proposal the rules would forbid.
 */
import type { Action, Evidence, Insight } from "../../schemas";
import { DEFAULT_PLAN, judgeFinding } from "../agent";
import type { ActionPlan, ActionRecord, InsightRecord, InstanceRecord } from "../state";
import { CURRENT_USER } from "./build";
import { NOW } from "./timeline";

const iso = (time: number) => new Date(time).toISOString();

/** The readings a finding's five signals are judged on. */
export type SignalReadings = Parameters<typeof fiveSignals>[0];

/** The five idle signals of a finding, all judged over the same time range. */
export function fiveSignals(options: {
  from: number;
  to: number;
  gpu: number;
  vramGb: number;
  vramFlat: boolean;
  cpu: number;
  networkMBps: number;
  lastActivityAt: number | null;
  /** false when the guest agent is missing: last activity cannot be read. */
  guestAgent?: boolean;
}): Evidence[] {
  const range = { from: iso(options.from), to: iso(options.to) };
  const agent = options.guestAgent ?? true;
  const lastActivityPasses =
    agent && options.lastActivityAt !== null
      ? options.to - options.lastActivityAt > 2 * 3_600_000
      : null;
  return [
    {
      signal: "gpu-utilization",
      value: options.gpu,
      threshold: 10,
      at: null,
      ...range,
      passes: options.gpu < 10,
    },
    {
      signal: "vram",
      value: options.vramGb,
      threshold: null,
      at: null,
      ...range,
      passes: options.vramFlat,
    },
    {
      signal: "cpu",
      value: options.cpu,
      threshold: 5,
      at: null,
      ...range,
      passes: options.cpu < 5,
    },
    {
      signal: "network",
      value: options.networkMBps,
      threshold: 1,
      at: null,
      ...range,
      passes: options.networkMBps < 1,
    },
    {
      signal: "last-activity",
      value: null,
      threshold: 2,
      at: agent && options.lastActivityAt !== null ? iso(options.lastActivityAt) : null,
      ...range,
      passes: lastActivityPasses,
    },
  ];
}

/** The parts of an idle finding a scenario writes; the agent decides the rest. */
export type IdleFindingSpec = {
  id: string;
  machines: InstanceRecord[];
  headline: string;
  confidenceReason: string;
  evidence: Evidence[];
  costAtStart: number;
  savingsPerDay: number;
  idleSince: number | null;
  detectedAt: number;
  /** True when only some machines of a multi-machine job are quiet (edge case A8). */
  partialCluster?: boolean;
  /** Age of the newest measurements when judged. Default 0: fresh. */
  dataAgeMinutes?: number;
  /** The action to propose if the rules allow one. */
  proposal?: {
    id: string;
    impact: string;
    snapshotSizeGb: number;
    snapshotStoragePerDay: number;
    plan?: ActionPlan;
  };
};

/**
 * Makes an idle finding, judged by the agent at the scenario's start. The
 * proposal is attached only if the agent's rules allow it.
 */
export function idleFinding(spec: IdleFindingSpec): {
  insight: InsightRecord;
  action: ActionRecord | null;
} {
  const facts = spec.machines.map((machine) => machine.instance);
  const judgement = judgeFinding({
    instances: facts,
    evidence: spec.evidence,
    dataAgeMinutes: spec.dataAgeMinutes ?? 0,
    lastActivityAt: spec.machines[0]?.lastActivityAt ?? null,
    partialCluster: spec.partialCluster,
    now: NOW,
  });
  const proposal = judgement.proposes ? spec.proposal : undefined;
  const owner = facts[0]?.owner ?? CURRENT_USER;
  const scratchGb = facts.reduce((sum, instance) => sum + instance.scratchDiskUsedGb, 0);

  const insight: Insight = {
    id: spec.id,
    type: judgement.type,
    status: judgement.blockedBy !== null || judgement.confidence === "low" ? "watching" : "open",
    resourceIds: facts.map((instance) => instance.id),
    headline: spec.headline,
    confidence: judgement.confidence,
    confidenceReason: spec.confidenceReason,
    blockedBy: judgement.blockedBy,
    limitedSignals: judgement.limitedSignals,
    mutedUntil: null,
    resolvedReason: null,
    evidence: spec.evidence,
    costSoFar: spec.costAtStart,
    savingsPerDay: judgement.type === "unused-commitment" ? 0 : spec.savingsPerDay,
    idleSince: spec.idleSince === null ? null : iso(spec.idleSince),
    proposedActionId: proposal?.id ?? null,
    detectedAt: iso(spec.detectedAt),
    snoozedUntil: null,
    dismissReason: null,
    limitBefore: null,
    stoppedOutside: null,
    closedAt: null,
  };

  const action: Action | null = proposal
    ? {
        id: proposal.id,
        insightId: spec.id,
        type: "snapshot-and-stop",
        status: "proposed",
        restartable: true,
        lostOnStop: [
          "Programs running in memory",
          ...(scratchGb > 0 ? [`${scratchGb} GB on the scratch disk`] : []),
        ],
        notifies: owner,
        impact: proposal.impact,
        savingsPerDay: spec.savingsPerDay,
        snapshotStoragePerDay: proposal.snapshotStoragePerDay,
        snapshotSizeGb: proposal.snapshotSizeGb,
        steps: [],
        undoSteps: [],
        trigger: null,
        targetResourceId: null,
        attempt: 1,
        withoutSnapshot: false,
        approvedBy: null,
        executedAt: null,
        undoExpiresAt: null,
        error: null,
      }
    : null;

  // Waste is counted only for a finding Guardian stands behind.
  const accrues = insight.status === "open";
  return {
    insight: { insight, costAtStart: spec.costAtStart, accrues },
    action: action
      ? actionRecord(action, insight.resourceIds, proposal?.plan ?? DEFAULT_PLAN)
      : null,
  };
}

/** A fresh, unapproved action record. */
export function actionRecord(
  action: Action,
  instanceIds: string[],
  plan: ActionPlan,
): ActionRecord {
  return {
    action,
    instanceIds,
    plan,
    approvedAt: null,
    approvedBy: null,
    attempt: 1,
    attemptStartedAt: null,
    triggeredAt: null,
    skipSnapshot: false,
    withoutSnapshot: false,
    cancelledAt: null,
    cancelReason: null,
    protectedAt: null,
    undoRequests: [],
    recheckResult: null,
    applied: new Set(),
  };
}

/**
 * Marks an action as done before the scenario starts: approved at a
 * moment (by nobody when automatic), its re-check passed, and its effects
 * (stopped billing, step rows, the completion row) already history.
 */
export function asHistory(record: ActionRecord, approvedAt: number, approvedBy: string | null) {
  record.approvedAt = approvedAt;
  record.attemptStartedAt = approvedAt;
  record.approvedBy = approvedBy;
  record.recheckResult = { passed: true };
  record.applied = new Set(["stopped-1", "ended-1", "step-0-1", "step-1-1", "step-2-1"]);
  return record;
}
