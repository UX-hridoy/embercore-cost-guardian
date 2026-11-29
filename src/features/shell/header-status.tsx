"use client";

import { AgentStatus } from "@/components/guardian/agent-status/agent-status";

import { useGuardianStatus } from "../shared/queries/use-guardian-status";
import { useNow } from "../shared/use-now";
import { agentStatusView, type StatusQueryState } from "./agent-status-label";

/** The Agent Status in the page header, from `getGuardianStatus()`, polled every 60 s. */
export function HeaderStatus() {
  const query = useGuardianStatus();
  const now = useNow();
  const state: StatusQueryState = query.isPending
    ? { state: "pending" }
    : query.isError
      ? { state: "error" }
      : { state: "success", status: query.data };
  const { tone, label, announcement } = agentStatusView(state, now);
  // Screen readers hear only `announcement`, which changes with the state, not with the clock.
  return <AgentStatus tone={tone} label={label} announcement={announcement} />;
}

/** What the header shows before the browser has rendered: the loading status. */
export function HeaderStatusFallback() {
  return <AgentStatus tone="paused" label="Loading" announcement="Loading Guardian’s status" />;
}
