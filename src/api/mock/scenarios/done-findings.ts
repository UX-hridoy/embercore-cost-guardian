/**
 * The 14 findings in "Done" on Monday morning (screen 01.9: "Done · 14").
 * The first five are the rows 01.9 draws, word for word; the other nine
 * are written in the same voice from the edge-case outcomes. The machines
 * they refer to are stopped now and cost nothing (contract section 9).
 *
 * They add up to the "This month" card of screen 05.1: five stops (three
 * approved, two automatic) and three findings muted as busy.
 */
import type { Insight } from "../../schemas";
import { DEFAULT_PLAN } from "../agent";
import { roundToCent } from "../billing";
import { dismissedRow } from "../log-rows";
import type { ActionRecord, InsightRecord, InstanceRecord, SeedEvent } from "../state";
import { firstName } from "../words";
import { budgetFinding } from "./budget-finding";
import { actionRecord, asHistory, fiveSignals } from "./findings";
import { DONE_MACHINES } from "./done-machines";
import { IDLE_DONE, SECONDS_TO_STOP, at, type DoneSpec, type Outcome } from "./done-specs";
import { IDLE, buildMachines } from "./fleet";

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
/** Snapshot storage, $ per GB per day: $0.40 for the hero's 80 GB disk. */
const STORAGE_PER_GB_DAY = 0.005;

const iso = (time: number) => new Date(time).toISOString();

/** What a done idle finding, its machine, action and log row look like. */
type Built = {
  machines: InstanceRecord[];
  insight: InsightRecord;
  action: ActionRecord | null;
  event: SeedEvent;
};

/** The moment the finding closed, and when its machine stopped. */
function endsOf(outcome: Outcome): { closedAt: number; stoppedAt: number } {
  return outcome.kind === "stopped"
    ? { closedAt: outcome.stoppedAt, stoppedAt: outcome.stoppedAt }
    : { closedAt: outcome.at, stoppedAt: outcome.machineStoppedAt };
}

/** A completed Snapshot & stop, approved by a person or by Guardian under an automatic rule. */
function completedStop(spec: DoneSpec, machines: InstanceRecord[], savingsPerDay: number) {
  if (spec.outcome.kind !== "stopped") return null;
  const { stoppedAt, approvedBy, snapshotGb } = spec.outcome;
  const gpus = machines.reduce((sum, m) => sum + m.instance.gpuCount, 0);
  const record = actionRecord(
    {
      id: spec.id.replace("ins_", "act_"),
      insightId: spec.id,
      type: "snapshot-and-stop",
      status: "proposed",
      restartable: true,
      lostOnStop: ["Programs running in memory"],
      notifies: machines[0]?.instance.owner ?? "ops@acme.ai",
      impact: `Stops ${gpus} GPUs · keeps a ${snapshotGb} GB snapshot · saves up to $${savingsPerDay.toFixed(2)}/day`,
      savingsPerDay,
      snapshotStoragePerDay: roundToCent(snapshotGb * STORAGE_PER_GB_DAY),
      snapshotSizeGb: snapshotGb,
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
    },
    machines.map((m) => m.instance.id),
    DEFAULT_PLAN,
  );
  // Its effects (stopped billing, the log rows) are already part of the history.
  return asHistory(record, stoppedAt - SECONDS_TO_STOP * SECOND, approvedBy);
}

/** The one log row that records how a done finding ended. */
function outcomeEvent(spec: DoneSpec, name: string, ids: string[]): SeedEvent {
  const { outcome } = spec;
  const refs = { insightId: spec.id, actionId: null, resourceIds: ids };
  const base = { id: `evt_${spec.id.slice(-3)}`, refs };
  if (outcome.kind === "stopped") {
    const how = outcome.approvedBy === null ? " automatically" : "";
    return {
      ...base,
      refs: { ...refs, actionId: spec.id.replace("ins_", "act_") },
      timestamp: iso(outcome.stoppedAt + 4 * SECOND),
      actor: "guardian",
      kind: "action-completed",
      message: `Snapshot created · ${name} stopped${how}`,
    };
  }
  if (outcome.kind === "resolved") {
    const message =
      outcome.reason === "became-busy"
        ? `${name} became busy on its own`
        : `${name} was already stopped by ${firstName(outcome.by ?? "someone")}`;
    return {
      ...base,
      timestamp: iso(outcome.at),
      actor: "guardian",
      kind: "insight-resolved",
      message,
    };
  }
  const reason = outcome.kind === "muted" ? "actually-busy" : "not-now";
  return {
    ...dismissedRow(outcome.by, reason, { name, muteDays: 7 }, refs),
    ...base,
    timestamp: iso(outcome.at),
  };
}

/** Builds one done idle finding with its stopped machine. */
function buildIdleDone(spec: DoneSpec): Built {
  const { closedAt, stoppedAt } = endsOf(spec.outcome);
  const machineSpec = DONE_MACHINES[spec.machine];
  const machines = buildMachines(machineSpec, {
    behavior: IDLE,
    lastActivityAt: spec.idleSince,
    running: [{ from: Date.parse(machineSpec.facts.startedAt), to: stoppedAt }],
  });
  const hourly = machines.reduce(
    (sum, m) => sum + m.instance.pricePerGpuHour * m.instance.gpuCount,
    0,
  );
  const snapshotGb = spec.outcome.kind === "stopped" ? spec.outcome.snapshotGb : 80;
  const savingsPerDay = roundToCent(hourly * 24 - snapshotGb * STORAGE_PER_GB_DAY);
  const counted = spec.outcome.kind === "stopped" || spec.outcome.kind === "resolved";
  const costSoFar = counted ? roundToCent((hourly * (closedAt - spec.idleSince)) / HOUR) : 0;
  const action = completedStop(spec, machines, savingsPerDay);
  const ids = machines.map((m) => m.instance.id);
  const { outcome } = spec;
  const evidence = fiveSignals({
    from: spec.idleSince,
    to: closedAt,
    gpu: 3,
    vramGb: 1.1,
    vramFlat: true,
    cpu: 2,
    networkMBps: spec.confidence === "high" ? 0.1 : 3.8,
    lastActivityAt: spec.idleSince,
  });
  const insight: Insight = {
    id: spec.id,
    type: "idle",
    status: outcome.kind === "stopped" || outcome.kind === "resolved" ? "resolved" : outcome.kind,
    resourceIds: ids,
    headline: spec.headline,
    confidence: spec.confidence,
    confidenceReason:
      spec.confidence === "high"
        ? "All 5 signals agree"
        : "4 of 5 signals agree; network is not quiet",
    blockedBy: null,
    limitedSignals: false,
    mutedUntil: outcome.kind === "muted" ? iso(outcome.at + 7 * DAY) : null,
    resolvedReason:
      outcome.kind === "stopped" ? "stopped" : outcome.kind === "resolved" ? outcome.reason : null,
    evidence,
    costSoFar,
    savingsPerDay,
    idleSince: iso(spec.idleSince),
    proposedActionId: action?.action.id ?? null,
    detectedAt: iso(spec.idleSince + 2 * HOUR),
    snoozedUntil: null,
    dismissReason:
      outcome.kind === "muted" ? "actually-busy" : outcome.kind === "dismissed" ? "not-now" : null,
    limitBefore: null,
    closedAt: iso(closedAt),
    stoppedOutside:
      outcome.kind === "resolved" && outcome.reason === "stopped-by-other" && outcome.by
        ? { by: outcome.by, at: iso(outcome.at), via: "instances-page", withSnapshot: true }
        : null,
  };
  if (outcome.kind === "resolved" && outcome.by) {
    for (const machine of machines) machine.stoppedBy = outcome.by;
  }
  const name = machines[0]?.instance.name ?? spec.machine;
  return {
    machines,
    insight: { insight, costAtStart: costSoFar, accrues: false },
    action,
    event: outcomeEvent(spec, name, ids),
  };
}

/**
 * The two budget findings of the Done tab. ins_d03 is 01.9's third row:
 * the limit was $8,000 until Sam raised it to $10,000 on Tue 18 Nov at
 * 10:20, which closed the budget finding of that time (edge case C11).
 * ins_d07 is an earlier one that closed itself when spend slowed.
 */
function budgetDone(): { insights: InsightRecord[]; events: SeedEvent[] } {
  const refs = { actionId: null, resourceIds: ["bud_01"] };
  return {
    insights: [
      budgetFinding({
        id: "ins_d03",
        headline: "Budget raised to $10,000",
        confidenceReason: "Based on 3 clusters at $15.28/hour",
        detectedAt: at(17, 21, 40),
        status: "resolved",
        resolvedReason: "budget-raised",
        limitBefore: 8000,
        closedAt: at(18, 10, 20),
      }),
      budgetFinding({
        id: "ins_d07",
        headline: "Back on pace on its own",
        confidenceReason: "Based on 3 clusters at $13.10/hour",
        detectedAt: at(7, 16, 20),
        status: "resolved",
        resolvedReason: "back-on-pace",
        closedAt: at(9, 8, 0),
      }),
    ],
    events: [
      {
        id: "evt_d03",
        timestamp: iso(at(18, 10, 20)),
        actor: "sam@acme.ai",
        kind: "setting-changed",
        message: "Sam raised the budget to $10,000",
        refs: { ...refs, insightId: "ins_d03" },
      },
      {
        id: "evt_d07",
        timestamp: iso(at(9, 8, 0)),
        actor: "guardian",
        kind: "insight-resolved",
        message: "Spend slowed. The budget is back on pace",
        refs: { ...refs, insightId: "ins_d07" },
      },
    ],
  };
}

/** Everything the Done tab needs: findings, their stopped machines, completed actions and log rows. */
export function buildDoneFindings(options: { withBudget?: boolean } = {}) {
  const idle = IDLE_DONE.map(buildIdleDone);
  const budget = options.withBudget === false ? { insights: [], events: [] } : budgetDone();
  return {
    machines: idle.flatMap((done) => done.machines),
    insights: [...idle.map((done) => done.insight), ...budget.insights],
    actions: idle.flatMap((done) => (done.action ? [done.action] : [])),
    activity: [...idle.map((done) => done.event), ...budget.events],
  };
}
