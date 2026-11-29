/**
 * The words of the activity log (screen 05.1). Each function returns one
 * row: the message, its second line (`detail`) and the money it is about
 * (`amount`, a number the screen formats). The mock writes them as a real
 * backend would; `world.ts`, `actions.ts` and the scenarios decide when.
 */
import type { ActivityEvent, Evidence } from "../schemas";
import { agreeingSignals } from "./agent";
import { hourlyCost, roundToCent } from "./billing";
import type { InstanceRecord } from "./state";
import { clockTime, dollars, duration, firstName } from "./words";

/** A log row before it gets its id and time. */
export type LogRow = Omit<ActivityEvent, "id" | "timestamp">;

/** The links of a row about an action. */
export type Refs = ActivityEvent["refs"];

/** The name of the resource some machines form: the cluster's name, or the machine's. */
const nameOf = (machines: readonly InstanceRecord[]) => machines[0]?.instance.name ?? "the cluster";

/** "3 H100s". */
function gpusOf(machines: readonly InstanceRecord[]): string {
  const gpus = machines.reduce((sum, machine) => sum + machine.instance.gpuCount, 0);
  const type = machines[0]?.instance.gpuType ?? "GPU";
  return `${gpus} ${type}${gpus === 1 ? "" : "s"}`;
}

/** What the machines cost per hour while they run. */
const hourlyOf = (machines: readonly InstanceRecord[]) =>
  roundToCent(machines.reduce((sum, machine) => sum + hourlyCost(machine), 0));

/** "Noticed training-cluster-2 went quiet" at `idleSince`. */
export function noticedRow(machines: readonly InstanceRecord[], refs: Refs): LogRow {
  return {
    actor: "guardian",
    kind: "insight-created",
    message: `Noticed ${nameOf(machines)} went quiet`,
    detail: "Job ended · watching",
    amount: null,
    refs,
  };
}

/** "Proposed stopping 3 idle H100s", when the agent is sure. */
export function proposedRow(
  machines: readonly InstanceRecord[],
  finding: { idleFor: number; confidence: string; wasted: number },
  refs: Refs,
): LogRow {
  return {
    actor: "guardian",
    kind: "action-proposed",
    message: `Proposed stopping ${gpusOf(machines).replace(/^(\d+) /, "$1 idle ")}`,
    detail: `Idle ${duration(finding.idleFor)} · ${finding.confidence} confidence`,
    amount: { usd: roundToCent(finding.wasted), per: null, effect: "wasted" },
    refs,
  };
}

/** "Forecast: budget runs out Wednesday afternoon", with the spend at that moment. */
export function forecastRow(
  message: string,
  scope: { project: string; spent: number; limit: number },
  refs: Refs,
): LogRow {
  return {
    actor: "guardian",
    kind: "insight-created",
    message,
    detail: `${scope.project} · ${dollars(Math.floor(scope.spent))} of ${dollars(scope.limit)}`,
    amount: null,
    refs,
  };
}

/** "Sam approved: snapshot & stop", or "… stop without snapshot" after the second confirmation (B5). */
export function approvedRow(
  who: string,
  type: "snapshot-and-stop" | "graceful-stop-job" | "stop-without-snapshot",
  machines: readonly InstanceRecord[],
  refs: Refs,
): LogRow {
  const what =
    type === "graceful-stop-job"
      ? `stop ${nameOf(machines)} gracefully`
      : type === "stop-without-snapshot"
        ? "stop without snapshot"
        : "snapshot & stop";
  return {
    actor: who,
    kind: "action-approved",
    message: `${firstName(who)} approved: ${what}`,
    detail: "From the review panel",
    amount: null,
    refs,
  };
}

/** "Sam retried: snapshot & stop", after a failed attempt. */
export function retriedRow(
  who: string,
  attempt: number,
  refs: Refs,
  withoutSnapshot = false,
): LogRow {
  return {
    actor: who,
    kind: "action-approved",
    message: `${firstName(who)} retried: ${withoutSnapshot ? "stop without snapshot" : "snapshot & stop"}`,
    detail: `Attempt ${attempt} · starts again at the re-check`,
    amount: null,
    refs,
  };
}

/** "Re-checked: still idle", the first step done. */
export function recheckedRow(evidence: readonly Evidence[], refs: Refs): LogRow {
  return {
    actor: "guardian",
    kind: "action-step",
    message: "Re-checked: still idle",
    detail: `${agreeingSignals(evidence)} of ${evidence.length} signals`,
    amount: null,
    refs,
  };
}

/** "Snapshot of the 80 GB disk saved", the second step done. */
export function snapshotRow(
  machines: readonly InstanceRecord[],
  snapshot: { sizeGb: number; storagePerDay: number; tookMs: number },
  refs: Refs,
): LogRow {
  return {
    actor: "system",
    kind: "action-step",
    message: `Snapshot of the ${snapshot.sizeGb} GB disk saved`,
    detail: `${machines[0]?.instance.region ?? "us-east"} · took ${duration(snapshot.tookMs)}`,
    amount: { usd: snapshot.storagePerDay, per: "day", effect: "costs" },
    refs,
  };
}

/** "Stopped 3 H100s in training-cluster-2", the third step done. */
export function stoppedRow(
  machines: readonly InstanceRecord[],
  undoExpiresAt: number,
  refs: Refs,
): LogRow {
  return {
    actor: "guardian",
    kind: "action-step",
    message: `Stopped ${gpusOf(machines)} in ${nameOf(machines)}`,
    detail: `GPUs held for undo until ${clockTime(undoExpiresAt)}`,
    amount: null,
    refs,
  };
}

/** "Billing stopped for training-cluster-2", the last step done. */
export function billingStoppedRow(machines: readonly InstanceRecord[], refs: Refs): LogRow {
  return {
    actor: "system",
    kind: "action-completed",
    message: `Billing stopped for ${nameOf(machines)}`,
    detail: "Confirmed and logged",
    amount: { usd: hourlyOf(machines), per: "hour", effect: "saves" },
    refs,
  };
}

/** "finetune-llama-70b saved its work and stopped", a graceful stop done. */
export function jobPausedRow(machines: readonly InstanceRecord[], refs: Refs): LogRow {
  return {
    actor: "guardian",
    kind: "action-completed",
    message: `${nameOf(machines)} saved its work and stopped`,
    detail: null,
    amount: { usd: hourlyOf(machines), per: "hour", effect: "saves" },
    refs,
  };
}

/** "Sam undid the stop: training-cluster-2 is running again". */
export function undoneRow(who: string, machines: readonly InstanceRecord[], refs: Refs): LogRow {
  return {
    actor: who,
    kind: "action-undone",
    message: `${firstName(who)} undid the stop: ${nameOf(machines)} is running again`,
    detail: "Programs were not restored",
    amount: { usd: hourlyOf(machines), per: "hour", effect: "costs" },
    refs,
  };
}

/** A failure or a cancellation, with the agent's plain-English message. */
export function endedBadlyRow(
  kind: "action-failed" | "action-cancelled",
  message: string,
  refs: Refs,
): LogRow {
  return { actor: "guardian", kind, message, detail: null, amount: null, refs };
}

/** "Maya dismissed: actually busy" / "sweep-runner-1 · muted for 7 days". */
export function dismissedRow(
  who: string,
  reason: "actually-busy" | "not-now",
  subject: { name: string; muteDays: number },
  refs: Refs,
): LogRow {
  return {
    actor: who,
    kind: "insight-dismissed",
    message: `${firstName(who)} dismissed: ${reason === "actually-busy" ? "actually busy" : "not now"}`,
    detail:
      reason === "actually-busy"
        ? `${subject.name} · muted for ${subject.muteDays} days`
        : subject.name,
    amount: null,
    refs,
  };
}

/** A person's change of a setting, with no second line. */
export function settingRow(who: string, message: string, refs: Refs): LogRow {
  return { actor: who, kind: "setting-changed", message, detail: null, amount: null, refs };
}
