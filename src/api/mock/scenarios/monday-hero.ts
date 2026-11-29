/**
 * The hero of Monday morning: training-cluster-2 (3 × H100) finished its
 * job on Sunday at 08:10 and has been idle since. The variants of the
 * review panel (medium confidence, limited signals, scratch disk, the
 * failure plans) change one fact here and let the agent judge again.
 */
import type { Instance } from "../../schemas";
import type { ActionPlan, InstanceRecord } from "../state";
import { fiveSignals, idleFinding } from "./findings";
import { IDLE, TRAINING, buildResource, type Behavior } from "./fleet";
import { DETECTED, JOB_ENDED, LAST_API_CALL, NOW } from "./timeline";

const HOUR = 3_600_000;

/** What a variant changes about the hero. */
export type HeroOptions = {
  /** How the action goes once approved. */
  plan?: ActionPlan;
  /** Changes to the idle behavior after the job ended (e.g. network still busy). */
  idle?: Partial<Behavior>;
  /** Changes to the machines' facts (e.g. no guest agent). */
  facts?: Partial<Instance>;
  /** Data on the scratch disk of the first machine, in GB. */
  scratchDiskGb?: number;
  confidenceReason?: string;
  /** When the job ended. Detection follows 2 hours of agreeing signals later. */
  jobEndedAt?: number;
  /** The waste so far at 08:04. Default: the build log's $214.20. */
  costAtStart?: number;
};

/** Who made Sunday's last API call, and how (screen 02.1). */
export const MAYA_API_CALL = { kind: "api-call", by: "maya@acme.ai" } as const;

/** The build log's figures for the hero. */
export const HERO_FIGURES = { wastedSoFar: 214.2, savingsPerDay: 214.88 } as const;

/** Builds the hero's machines, its finding and its Snapshot & stop proposal. */
export function buildHero(options: HeroOptions = {}) {
  const jobEnded = options.jobEndedAt ?? JOB_ENDED;
  const idle = { ...IDLE, ...options.idle };
  const lastActivityAt = jobEnded === JOB_ENDED ? LAST_API_CALL : jobEnded + 2 * 60_000;
  const machines: InstanceRecord[] = buildResource("trainingCluster2", {
    behavior: TRAINING,
    changes: [{ from: jobEnded, behavior: idle }],
    lastActivityAt,
    // Monday's last activity: an API call from Maya on Sunday at 08:12 (screen 02.1).
    lastActivity: lastActivityAt === LAST_API_CALL ? MAYA_API_CALL : undefined,
    facts: options.facts,
  });
  const first = machines[0];
  if (first && options.scratchDiskGb) {
    first.instance = { ...first.instance, scratchDiskUsedGb: options.scratchDiskGb };
  }
  const guestAgent = options.facts?.guestAgent ?? true;
  const finding = idleFinding({
    id: "ins_19c",
    machines,
    headline: "3 H100s look idle",
    confidenceReason: options.confidenceReason ?? "All 5 signals agree for 24 hours",
    evidence: fiveSignals({
      from: jobEnded,
      to: NOW,
      gpu: idle.gpu,
      vramGb: idle.vramGb,
      vramFlat: true,
      cpu: idle.cpu,
      networkMBps: idle.networkMBps,
      lastActivityAt,
      guestAgent,
    }),
    costAtStart: options.costAtStart ?? HERO_FIGURES.wastedSoFar,
    savingsPerDay: HERO_FIGURES.savingsPerDay,
    idleSince: jobEnded,
    detectedAt: jobEnded === JOB_ENDED ? DETECTED : jobEnded + 2 * HOUR,
    proposal: {
      id: "act_55",
      impact: "Stops 3 GPUs · keeps an 80 GB snapshot · saves up to $214.88/day",
      snapshotSizeGb: 80,
      snapshotStoragePerDay: 0.4,
      plan: options.plan,
    },
  });
  return { machines, ...finding };
}
