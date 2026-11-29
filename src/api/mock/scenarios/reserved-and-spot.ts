/**
 * Scenario "reserved-and-spot" (edge cases B13 and B14; screen 02.13).
 * Monday morning plus two idle resources:
 *
 * - reserved-pool-1: 3 reserved H100s, prepaid, unused for 24 hours. An
 *   "unused commitment" finding: stopping saves nothing, so no proposal.
 * - sweep-spot-1: 2 spot H100s idle for 12 hours. A normal proposal; the
 *   screen adds the caution that the spot price may differ on restart.
 *
 * - sweep-runner-2: an idle A100 with a job queued for 09:00, so 02.13's
 *   "Move a waiting job here. sweep-runner-2 is queued" comes from data.
 *
 * The added machines run and bill, so the budget follows them.
 */
import type { MockState } from "../state";
import { spendOf } from "./build";
import { fiveSignals, idleFinding } from "./findings";
import { EXTRA_RESOURCES } from "./fleet-extra";
import { IDLE, buildMachines } from "./fleet";
import { MAYA_API_CALL } from "./monday-hero";
import { MONDAY_FIGURES, buildMondayMorning, mondayBudgetFinding } from "./monday-morning";
import { LAST_API_CALL, NOW } from "./timeline";

const HOUR = 3_600_000;
const RESERVED_SINCE = Date.parse(EXTRA_RESOURCES.reservedPool1.facts.startedAt);
/** sweep-spot-1's job ended on Sunday at 20:04, 12 hours before now. */
const SPOT_IDLE_SINCE = NOW - 12 * HOUR;
const quiet = { gpu: 4, vramGb: 1.2, vramFlat: true, cpu: 2, networkMBps: 0.1 };

/** Builds the reserved-and-spot state. */
export function buildReservedAndSpot(): MockState {
  const reserved = buildMachines(EXTRA_RESOURCES.reservedPool1, {
    behavior: IDLE,
    lastActivityAt: LAST_API_CALL,
    lastActivity: MAYA_API_CALL,
  });
  const spot = buildMachines(EXTRA_RESOURCES.sweepSpot1, {
    behavior: { ...IDLE, gpu: 91, vramGb: 61, cpu: 72, networkMBps: 40, powerWatts: 650 },
    changes: [{ from: SPOT_IDLE_SINCE, behavior: IDLE }],
    lastActivityAt: SPOT_IDLE_SINCE + 2 * 60_000,
  });

  // Waiting for its queued job; Guardian waits for the job, so it has no finding of its own.
  const queued = buildMachines(EXTRA_RESOURCES.sweepRunner2, {
    behavior: IDLE,
    lastActivityAt: Date.parse(EXTRA_RESOURCES.sweepRunner2.facts.startedAt) + 5 * 60_000,
  });

  const unused = idleFinding({
    id: "ins_51r",
    machines: reserved,
    headline: "3 reserved H100s are unused",
    confidenceReason: "All 5 signals agree for 24 hours",
    evidence: fiveSignals({
      from: RESERVED_SINCE,
      to: NOW,
      ...quiet,
      lastActivityAt: LAST_API_CALL,
    }),
    // 24 hours × 3 × $2.40 (screen 02.13).
    costAtStart: 172.8,
    savingsPerDay: 0,
    idleSince: RESERVED_SINCE,
    detectedAt: RESERVED_SINCE + 2 * HOUR,
  });
  const spotFinding = idleFinding({
    id: "ins_52s",
    machines: spot,
    headline: "2 spot H100s look idle",
    confidenceReason: "All 5 signals agree for 12 hours",
    evidence: fiveSignals({
      from: SPOT_IDLE_SINCE,
      to: NOW,
      ...quiet,
      lastActivityAt: SPOT_IDLE_SINCE + 2 * 60_000,
    }),
    // 12 hours × 2 × $1.65.
    costAtStart: 39.6,
    // 2 × $1.65 × 24 h = $79.20, less $0.20 a day to keep a 40 GB snapshot.
    savingsPerDay: 79,
    idleSince: SPOT_IDLE_SINCE,
    detectedAt: SPOT_IDLE_SINCE + 2 * HOUR,
    proposal: {
      id: "act_62",
      impact: "Stops 2 GPUs · keeps a 40 GB snapshot · saves up to $79.00/day",
      snapshotSizeGb: 40,
      snapshotStoragePerDay: 0.2,
    },
  });

  const added = [...reserved, ...spot, ...queued];
  const spend = spendOf(added);
  return buildMondayMorning({
    scenarioId: "reserved-and-spot",
    budget: {
      ledgerCents: spend.ledgerCents,
      todayCents: MONDAY_FIGURES.todayCents + spend.todayCents,
    },
    budgetFinding: mondayBudgetFinding({
      headline: "Budget runs out Tuesday",
      confidenceReason: "Based on 7 clusters at $43.25/hour",
    }),
    extra: {
      machines: added,
      insights: [unused.insight, spotFinding.insight],
      actions: spotFinding.action ? [spotFinding.action] : [],
    },
  });
}
