/**
 * Scenario "stress-test" (screen 01.11). Monday morning pushed to its
 * limits, to check that nothing overflows, wraps badly or overlaps:
 *
 * - names of 50 characters and more (the idle cluster, its owner's address,
 *   the pause target), cut off with "…" and shown in full in a tooltip
 * - four more 16-GPU clusters, so the zone lists hold 8 rows and scroll
 * - six-figure amounts: about $115,000 of a $150,000 budget
 * - 1,217 findings, so the table has 122 pages
 *
 * The added clusters run and bill, so the budget follows them.
 */
import type { Insight } from "../../schemas";
import type { InsightRecord, InstanceRecord, MockState } from "../state";
import { spendOf } from "./build";
import { TRAINING, buildMachines, common, type ResourceSpec } from "./fleet";
import { MONDAY_FIGURES, buildMondayMorning } from "./monday-morning";
import { NOW, PERIOD_START, minutesAgo } from "./timeline";

const HOUR = 3_600_000;
const iso = (time: number) => new Date(time).toISOString();

/** The budget of the stress test. */
export const STRESS_LIMIT = 150_000;

/** How many findings the stress test holds in all (screen 01.11: "1,217 findings"). */
export const STRESS_FINDING_COUNT = 1217;

/** A 16-GPU cluster of two 8 × H100 machines, running all month. */
function bigCluster(clusterId: string, name: string, ids: [string, string]): ResourceSpec {
  return {
    ids,
    clusterId,
    vramTotalGb: 80,
    facts: {
      ...common,
      name,
      owner: "research-platform-team@research.acme-labs.ai",
      gpuType: "H100",
      gpuCount: 8,
      capacityType: "on-demand",
      workloadType: "training",
      jobState: "running",
      pricePerGpuHour: 2.99,
      startedAt: iso(PERIOD_START),
      tags: ["pretrain"],
    },
  };
}

const BIG_CLUSTERS: ResourceSpec[] = [
  bigCluster("clu_s1", "vision-pretrain-a-multimodal-encoder-ablation-run-17", [
    "inst_s1a",
    "inst_s1b",
  ]),
  bigCluster("clu_s2", "vision-pretrain-b", ["inst_s2a", "inst_s2b"]),
  bigCluster("clu_s3", "speech-eval-nightly-regression-suite-with-long-name", [
    "inst_s3a",
    "inst_s3b",
  ]),
  bigCluster("clu_s4", "rag-indexer", ["inst_s4a", "inst_s4b"]),
];

/**
 * The bulk of the findings: closed ones, dismissed for now, spread over the
 * month, so the Done tab and the page count grow. They point at eval-runner,
 * which exists in every Monday variant.
 */
function dismissedFindings(count: number): InsightRecord[] {
  return Array.from({ length: count }, (_, index) => {
    const detectedAt = NOW - (index + 1) * 25 * 60_000;
    const insight: Insight = {
      id: `ins_s${String(index + 1).padStart(4, "0")}`,
      type: "idle",
      status: "dismissed",
      resourceIds: ["inst_e5a1"],
      headline:
        index === 0
          ? "Quiet for 9 hours after the nightly evaluation run finished on its own schedule"
          : "Dismissed for now",
      confidence: "medium",
      confidenceReason: "4 of 5 signals agree; network is not quiet",
      blockedBy: null,
      limitedSignals: false,
      mutedUntil: null,
      resolvedReason: null,
      evidence: [],
      costSoFar: 0,
      savingsPerDay: 0,
      idleSince: iso(detectedAt - 2 * HOUR),
      proposedActionId: null,
      detectedAt: iso(detectedAt),
      snoozedUntil: null,
      dismissReason: "not-now",
      limitBefore: null,
      // Each was dismissed five minutes after it was found.
      closedAt: iso(detectedAt + 5 * 60_000),
      stoppedOutside: null,
    };
    return { insight, costAtStart: 0, accrues: false };
  });
}

/** Builds the stress-test state. */
export function buildStressTest(): MockState {
  const added: InstanceRecord[] = BIG_CLUSTERS.flatMap((spec) =>
    buildMachines(spec, { behavior: { ...TRAINING, gpu: 91 }, lastActivityAt: minutesAgo(3) }),
  );
  const spend = spendOf(added);
  // Monday's 17 findings, plus enough closed ones to reach 1,217.
  const extraFindings = dismissedFindings(STRESS_FINDING_COUNT - 17);
  return buildMondayMorning({
    scenarioId: "stress-test",
    hero: {
      facts: {
        name: "research-llm-finetune-llama-3-70b-instruct-eu-west-2",
        owner: "maya.fernandez-oyelaran@research.acme-labs.ai",
        region: "eu-west-2",
      },
    },
    finetune: { facts: { name: "finetune-llama-70b-experiment-branch-lr-sweep-0003" } },
    budget: {
      limit: STRESS_LIMIT,
      ledgerCents: spend.ledgerCents,
      todayCents: MONDAY_FIGURES.todayCents + spend.todayCents,
    },
    extra: { machines: added, insights: extraFindings },
  });
}
