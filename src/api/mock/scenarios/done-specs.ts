/**
 * What happened to each idle finding in "Done" (screen 01.9). The first
 * four are 01.9's idle rows; the rest follow the edge-case outcomes. Only
 * the dismissal of sweep-runner-1 falls on Sunday or Monday, so the
 * Activity page (05.1) shows those two days as drawn.
 */
import { DEFAULT_PLAN } from "../agent";
import type { DoneMachineKey } from "./done-machines";

const SECOND = 1000;
/** Seconds from approval to the machines being stopped, in the default plan. */
export const SECONDS_TO_STOP =
  DEFAULT_PLAN.stepSeconds[0] + DEFAULT_PLAN.stepSeconds[1] + DEFAULT_PLAN.stepSeconds[2];

/** A moment in November 2025, UTC. */
export const at = (day: number, hour: number, minute = 0, second = 0) =>
  Date.UTC(2025, 10, day, hour, minute, second);

/** How a done finding ended. */
export type Outcome =
  | { kind: "stopped"; stoppedAt: number; approvedBy: string | null; snapshotGb: number }
  | { kind: "muted" | "dismissed"; at: number; by: string; machineStoppedAt: number }
  | {
      kind: "resolved";
      reason: "became-busy" | "stopped-by-other";
      at: number;
      machineStoppedAt: number;
      by?: string;
    };

export type DoneSpec = {
  id: string;
  headline: string;
  machine: DoneMachineKey;
  confidence: "high" | "medium";
  idleSince: number;
  outcome: Outcome;
};

/** The idle findings of the Done tab. */
export const IDLE_DONE: DoneSpec[] = [
  // The five rows of screen 01.9.
  {
    id: "ins_d01",
    headline: "Stopped after a snapshot",
    machine: "evalRunner4",
    confidence: "high",
    idleSince: at(21, 14),
    outcome: {
      kind: "stopped",
      stoppedAt: at(22, 11, 15),
      approvedBy: "sam@acme.ai",
      snapshotGb: 88,
    },
  },
  {
    id: "ins_d02",
    headline: "Stopped automatically",
    machine: "batchEval2",
    confidence: "high",
    idleSince: at(21, 19),
    outcome: { kind: "stopped", stoppedAt: at(22, 2, 9, 33), approvedBy: null, snapshotGb: 192 },
  },
  {
    id: "ins_d04",
    headline: "Dismissed as busy",
    machine: "sweepRunner1",
    confidence: "medium",
    idleSince: at(24, 5, 30),
    outcome: {
      kind: "muted",
      at: at(24, 7, 40),
      by: "maya@acme.ai",
      machineStoppedAt: at(24, 7, 58),
    },
  },
  {
    id: "ins_d05",
    headline: "Became busy on its own",
    machine: "notebookDev3",
    confidence: "high",
    idleSince: at(21, 20),
    outcome: {
      kind: "resolved",
      reason: "became-busy",
      at: at(22, 6, 10),
      machineStoppedAt: at(22, 18),
    },
  },
  // Nine more in the same voice.
  {
    id: "ins_d06",
    headline: "Already stopped by Priya",
    machine: "llamaEval2",
    confidence: "high",
    idleSince: at(20, 9),
    outcome: {
      kind: "resolved",
      reason: "stopped-by-other",
      at: at(20, 13, 30),
      machineStoppedAt: at(20, 13, 30),
      by: "priya@acme.ai",
    },
  },
  {
    id: "ins_d08",
    headline: "Stopped after a snapshot",
    machine: "notebookDev1",
    confidence: "high",
    idleSince: at(17, 18),
    outcome: {
      kind: "stopped",
      stoppedAt: at(18, 9, 30),
      approvedBy: "maya@acme.ai",
      snapshotGb: 80,
    },
  },
  {
    id: "ins_d09",
    headline: "Stopped automatically at 03:12",
    machine: "renderTest1",
    confidence: "high",
    idleSince: at(19, 1),
    outcome: {
      kind: "stopped",
      stoppedAt: at(19, 3, 12) + SECONDS_TO_STOP * SECOND,
      approvedBy: null,
      snapshotGb: 48,
    },
  },
  {
    id: "ins_d10",
    headline: "Dismissed as busy",
    machine: "dataPrep2",
    confidence: "medium",
    idleSince: at(20, 12),
    outcome: { kind: "muted", at: at(20, 15), by: "priya@acme.ai", machineStoppedAt: at(20, 22) },
  },
  {
    id: "ins_d11",
    headline: "Dismissed as busy",
    machine: "tokenizerJob",
    confidence: "medium",
    idleSince: at(21, 8),
    outcome: { kind: "muted", at: at(21, 11), by: "dev@acme.ai", machineStoppedAt: at(21, 18) },
  },
  {
    id: "ins_d12",
    headline: "Resolved on its own: became busy",
    machine: "sweepRunner3",
    confidence: "high",
    idleSince: at(18, 22),
    outcome: {
      kind: "resolved",
      reason: "became-busy",
      at: at(19, 6, 30),
      machineStoppedAt: at(19, 20),
    },
  },
  {
    id: "ins_d13",
    headline: "Stopped after a snapshot",
    machine: "visionFt1",
    confidence: "high",
    idleSince: at(14, 23),
    outcome: { kind: "stopped", stoppedAt: at(15, 10), approvedBy: "sam@acme.ai", snapshotGb: 160 },
  },
  {
    id: "ins_d14",
    headline: "Dismissed for now",
    machine: "demoNotebook",
    confidence: "medium",
    idleSince: at(17, 9),
    outcome: { kind: "dismissed", at: at(17, 12), by: "sam@acme.ai", machineStoppedAt: at(17, 18) },
  },
];
