"use client";

import { isApiError } from "@/api";

import { useAction } from "../shared/queries/use-action";
import { useActivity } from "../shared/queries/use-activity";
import { useGuardianSettings } from "../shared/queries/use-guardian-settings";
import { useGuardianStatus } from "../shared/queries/use-guardian-status";
import { useInsight } from "../shared/queries/use-insight";
import { useInstanceMetrics } from "../shared/queries/use-instance-metrics";
import { useInstances } from "../shared/queries/use-instances";
import { useResourceReadings } from "../shared/queries/use-resource-readings";
import { useNow } from "../shared/use-now";
import { CURRENT_USER } from "../shell/current-user";
import { resourceIdOf } from "../dashboard/model/fleet";
import { useActionWatch } from "./action-watch";
import type { AutomaticRule, ReviewInput } from "./model/review-input";

/** 18 readings over 48 hours: one per sparkline tick (decision 46). */
export const SPARKLINE_WINDOW = { hours: 48, points: 18 } as const;

/** The same filter as the dashboard's, so they share one cached read. */
const SETTING_CHANGES = { kinds: ["setting-changed" as const], limit: 50 };

export type ReviewDataState =
  | { status: "pending" }
  | { status: "not-found" }
  | { status: "error"; retry: () => void; retrying: boolean }
  | { status: "success"; input: ReviewInput };

/**
 * Everything the review panel reads for one finding: the finding and its
 * action (polled every second while it runs), the machines, the
 * sparklines' readings, the first machine's newest reading (who was last
 * active, GPU use now), Guardian's status (stale data blocks approving)
 * and, for an automatic stop, who switched the rule on.
 */
export function useReviewData(findingId: string): ReviewDataState {
  const now = useNow();
  const watch = useActionWatch();
  const detail = useInsight(findingId);
  const instances = useInstances();
  const status = useGuardianStatus();
  const settings = useGuardianSettings();
  const settingChanges = useActivity(SETTING_CHANGES);

  // After an undo the finding no longer points at its action; the watch remembers it.
  const actionId = detail.data?.action?.id ?? watch.actionIdFor(findingId);
  const action = useAction(actionId);

  const firstMachine = instances.data?.find(
    (instance) => instance.id === detail.data?.insight.resourceIds[0],
  );
  const readings = useResourceReadings(
    firstMachine ? resourceIdOf(firstMachine) : null,
    SPARKLINE_WINDOW,
  );
  const latest = useInstanceMetrics(firstMachine?.id ?? null);

  if (isApiError(detail.error, "not-found")) return { status: "not-found" };
  const required = [detail, instances, status];
  if (required.some((query) => query.isError)) {
    return {
      status: "error",
      retrying: required.some((query) => query.isFetching),
      retry: () => required.forEach((query) => void query.refetch()),
    };
  }
  if (
    !detail.data ||
    !instances.data ||
    !status.data ||
    (actionId && !action.data && action.isLoading)
  ) {
    return { status: "pending" };
  }

  const autonomy =
    settings.data?.autonomy.find((setting) => setting.actionType === "snapshot-and-stop") ?? null;
  return {
    status: "success",
    input: {
      insight: detail.data.insight,
      action: action.data ?? detail.data.action,
      instances: instances.data,
      readings: readings.data ?? null,
      latest: latest.data?.readings.at(-1) ?? null,
      stale: status.data.state === "stale",
      dataAgeMs: Math.max(0, now - Date.parse(status.data.dataUpdatedAt)),
      currentUser: CURRENT_USER.email,
      autonomy,
      automaticRule: automaticRule(settingChanges.data),
      now,
    },
  };
}

/** The latest time someone switched "Stop idle GPUs" to Automatic, from the log. */
function automaticRule(
  events: readonly { actor: string; timestamp: string; message: string }[] | undefined,
): AutomaticRule | null {
  const event = events?.find(
    (row) =>
      row.actor.includes("@") &&
      row.message.includes("Stop idle GPUs") &&
      row.message.includes("Automatic"),
  );
  return event ? { by: event.actor, at: event.timestamp } : null;
}
