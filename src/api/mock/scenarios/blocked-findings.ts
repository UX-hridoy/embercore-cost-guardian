/**
 * Scenario "blocked-findings" (edge cases A4, A5, A6, A8, A17; screen 01.8,
 * "Watching · 5"). Monday morning plus quiet resources Guardian watches but
 * will not touch, each with the reason (`blockedBy`) and no proposal:
 *
 * - staging-inference: protected and idle for 6 h (A17)
 * - chat-endpoint: a serving endpoint, quiet overnight (A5)
 * - sweep-runner-2: waiting for a queued job (A4)
 * - finetune-llama-70b: 2 of 4 nodes are quiet, part of a running job (A8)
 * - eval-runner: someone was active 12 minutes ago (A6), as on Monday
 *
 * The added machines run and bill, so the budget follows them.
 */
import type { InsightRecord, InstanceRecord, MockState } from "../state";
import { spendOf } from "./build";
import { fiveSignals, idleFinding, type SignalReadings } from "./findings";
import { EXTRA_RESOURCES } from "./fleet-extra";
import { IDLE, buildMachines } from "./fleet";
import { MONDAY_FIGURES, buildMondayMorning, mondayBudgetFinding } from "./monday-morning";
import { NOW, minutesAgo } from "./timeline";

const HOUR = 3_600_000;
/** Serving traffic during the day. */
const SERVING = { gpu: 64, vramGb: 30, cpu: 38, networkMBps: 18, powerWatts: 240, processes: [] };
/** Overnight: little traffic, but still some (1.6 MB/s), so 4 of 5 signals agree. */
const QUIET_SERVING = {
  gpu: 3,
  vramGb: 20,
  cpu: 4,
  networkMBps: 1.6,
  powerWatts: 90,
  processes: [],
};
/** When chat-endpoint went quiet: Sunday 23:00. */
const QUIET_SINCE = Date.UTC(2025, 10, 23, 23);
/** When two of finetune-llama-70b's nodes went quiet. */
const NODES_QUIET_SINCE = NOW - 3 * HOUR;

/** A watched finding, judged by the agent. */
function watched(
  id: string,
  machines: InstanceRecord[],
  headline: string,
  confidenceReason: string,
  readings: SignalReadings,
  options: { costAtStart?: number; savingsPerDay?: number; partialCluster?: boolean } = {},
): InsightRecord {
  return idleFinding({
    id,
    machines,
    headline,
    confidenceReason,
    evidence: fiveSignals(readings),
    costAtStart: options.costAtStart ?? 0,
    savingsPerDay: options.savingsPerDay ?? 0,
    idleSince: readings.from,
    detectedAt: readings.from + 2 * HOUR,
    partialCluster: options.partialCluster,
  }).insight;
}

const quiet = { gpu: 4, vramGb: 1.2, vramFlat: true, cpu: 2, networkMBps: 0.1 };

/** Builds the blocked-findings state. */
export function buildBlockedFindings(): MockState {
  const staging = buildMachines(EXTRA_RESOURCES.stagingInference, {
    behavior: SERVING,
    changes: [{ from: NOW - 6 * HOUR, behavior: IDLE }],
    lastActivityAt: NOW - 6 * HOUR,
  });
  const chat = buildMachines(EXTRA_RESOURCES.chatEndpoint, {
    behavior: SERVING,
    changes: [{ from: QUIET_SINCE, behavior: QUIET_SERVING }],
    lastActivityAt: QUIET_SINCE,
  });
  const sweep = buildMachines(EXTRA_RESOURCES.sweepRunner2, {
    behavior: IDLE,
    lastActivityAt: Date.parse(EXTRA_RESOURCES.sweepRunner2.facts.startedAt) + 5 * 60_000,
  });
  const added = [...staging, ...chat, ...sweep];
  const spend = spendOf(added);

  const findings = [
    watched(
      "ins_41a",
      staging,
      "Protected and idle for 6 h",
      "All 5 signals agree for 6 hours",
      { from: NOW - 6 * HOUR, to: NOW, ...quiet, lastActivityAt: NOW - 6 * HOUR },
      { costAtStart: 18.6, savingsPerDay: 74 },
    ),
    watched("ins_42b", chat, "Quiet overnight", "4 of 5 signals agree. Traffic is low at night", {
      from: QUIET_SINCE,
      to: NOW,
      ...quiet,
      gpu: 3,
      vramGb: 20,
      cpu: 4,
      networkMBps: 1.6,
      lastActivityAt: QUIET_SINCE,
    }),
    watched(
      "ins_43c",
      sweep,
      "Waiting for a queued job",
      "All 5 signals agree. A job is queued for this machine",
      {
        from: Date.parse(EXTRA_RESOURCES.sweepRunner2.facts.startedAt),
        to: NOW,
        ...quiet,
        lastActivityAt: Date.parse(EXTRA_RESOURCES.sweepRunner2.facts.startedAt) + 5 * 60_000,
      },
    ),
  ];

  const state = buildMondayMorning({
    scenarioId: "blocked-findings",
    finetune: { lastActivityAt: minutesAgo(180) },
    budget: {
      ledgerCents: spend.ledgerCents,
      todayCents: MONDAY_FIGURES.todayCents + spend.todayCents,
    },
    budgetFinding: mondayBudgetFinding({
      headline: "Budget runs out Wednesday",
      confidenceReason: "Based on 7 clusters at $37.04/hour",
    }),
    extra: { machines: added, insights: findings },
  });

  // Two of finetune-llama-70b's four nodes went quiet 3 hours ago; the job still runs.
  const finetune = ["inst_9b10", "inst_9b11", "inst_9b12", "inst_9b13"].flatMap(
    (id) => state.instances.get(id) ?? [],
  );
  for (const node of finetune.slice(2)) node.profile.push({ from: NODES_QUIET_SINCE, ...IDLE });
  const partial = watched(
    "ins_44d",
    finetune,
    "2 of 4 nodes are quiet",
    "Only 2 of 4 nodes are quiet. The job is still running",
    {
      from: NODES_QUIET_SINCE,
      to: NOW,
      gpu: 48,
      vramGb: 64.6,
      vramFlat: false,
      cpu: 33,
      networkMBps: 17.6,
      lastActivityAt: minutesAgo(180),
    },
    { partialCluster: true },
  );
  state.insights.set(partial.insight.id, partial);
  return state;
}
