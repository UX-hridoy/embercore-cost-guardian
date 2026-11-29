/**
 * What the header's Agent Status says, worked out from the status query
 * and the current moment. Kept apart from the component so it can be
 * tested with plain values.
 */
import type { GuardianStatus } from "@/api";
import type { AgentStatusTone } from "@/components/guardian/agent-status/agent-status";

import { formatDuration, formatRelative } from "../shared/format";

const SECOND = 1000;
const MINUTE = 60 * SECOND;

/**
 * The visible label moves in steps, not every second: ages under a minute
 * in 10-second steps ("40 s ago"), longer ones by the minute.
 */
function steppedAge(milliseconds: number): number {
  const age = Math.max(0, milliseconds);
  return age < MINUTE
    ? Math.floor(age / (10 * SECOND)) * 10 * SECOND
    : Math.floor(age / MINUTE) * MINUTE;
}

export type StatusQueryState =
  { state: "pending" } | { state: "error" } | { state: "success"; status: GuardianStatus };

/**
 * `label` is what the header shows; `announcement` is what screen readers
 * hear. The announcement changes only when the state changes, so a clock
 * in the label ("Checked 40 s ago") is never read out every 10 seconds.
 */
export type AgentStatusView = { tone: AgentStatusTone; label: string; announcement: string };

/** True while Guardian is still gathering its first measurements (first use, 01.2). */
export function isLearning(status: GuardianStatus, now: number): boolean {
  return status.state === "live" && now < Date.parse(status.firstCheckAt);
}

/** The tone and words of the Agent Status. `now` is the data layer's clock. */
export function agentStatusView(query: StatusQueryState, now: number): AgentStatusView {
  if (query.state === "pending") {
    return { tone: "paused", label: "Loading", announcement: "Loading Guardian’s status" };
  }
  if (query.state === "error") {
    return { tone: "offline", label: "Not connected", announcement: "Guardian is not connected" };
  }

  const { status } = query;
  switch (status.state) {
    case "live": {
      if (isLearning(status, now)) {
        const switchedOn = Date.parse(status.switchedOnAt);
        const age = steppedAge(now - switchedOn);
        return {
          tone: "live",
          label: `Switched on ${formatRelative(switchedOn, switchedOn + age, "short")}`,
          announcement: "Guardian is getting started",
        };
      }
      const checkedAt = Date.parse(status.lastCheckAt);
      const age = steppedAge(now - checkedAt);
      return {
        tone: "live",
        label: `Checked ${formatRelative(checkedAt, checkedAt + age, "short")}`,
        announcement: "Guardian is watching",
      };
    }
    case "stale": {
      const age = steppedAge(now - Date.parse(status.dataUpdatedAt));
      return {
        tone: "stale",
        label: `Data is ${formatDuration(age)} old`,
        announcement: "Guardian’s data is out of date",
      };
    }
    case "paused":
      return {
        tone: "paused",
        label: "Guardian is paused",
        announcement: "Guardian is paused",
      };
    case "offline":
      return { tone: "offline", label: "Not connected", announcement: "Guardian is not connected" };
  }
}
