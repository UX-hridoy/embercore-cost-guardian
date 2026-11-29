import { waitFor } from "@testing-library/react";

import { ApiError, isApiError } from "@/api";

import { renderDataHook } from "../test-utils";
import { queryKeys } from "./query-keys";
import { shouldRetry } from "./query-client";
import { useActivity } from "./use-activity";
import { useActivitySummary } from "./use-activity-summary";
import { useBudget } from "./use-budget";
import { useGuardianSettings } from "./use-guardian-settings";
import { useGuardianStatus } from "./use-guardian-status";
import { useInsight } from "./use-insight";
import { useInsights } from "./use-insights";
import { useInstances } from "./use-instances";
import { useResourceReadings, useResourcesReadings } from "./use-resource-readings";

describe("data hooks over Monday morning", () => {
  it("useGuardianStatus reads a live status", async () => {
    const { result } = renderDataHook(() => useGuardianStatus());
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.state).toBe("live");
  });

  it("useInstances reads every machine", async () => {
    const { result } = renderDataHook(() => useInstances());
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.filter((i) => i.status === "running")).toHaveLength(12);
  });

  it("useBudget reads the $10,000 budget", async () => {
    const { result } = renderDataHook(() => useBudget("project:llm-research"));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toMatchObject({ limit: 10000, spentToDate: 8240 });
  });

  it("useInsights reads all findings, or the filtered ones", async () => {
    const all = renderDataHook(() => useInsights());
    await waitFor(() => expect(all.result.current.isSuccess).toBe(true));
    expect(all.result.current.data).toHaveLength(17);
    const open = renderDataHook(() => useInsights({ status: ["open"] }));
    await waitFor(() => expect(open.result.current.isSuccess).toBe(true));
    expect(open.result.current.data?.map((insight) => insight.id)).toEqual(["ins_19c", "ins_20a"]);
  });

  it("useInsight waits for an id, then reads the finding and its action", async () => {
    const idle = renderDataHook(() => useInsight(null));
    expect(idle.result.current.fetchStatus).toBe("idle");
    const { result } = renderDataHook(() => useInsight("ins_19c"));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.action?.id).toBe("act_55");
  });

  it("useResourceReadings reads 72 readings; the batch hook reads several", async () => {
    const one = renderDataHook(() => useResourceReadings("clu_02"));
    await waitFor(() => expect(one.result.current.isSuccess).toBe(true));
    expect(one.result.current.data?.readings).toHaveLength(72);
    const many = renderDataHook(() => useResourcesReadings(["clu_02", "clu_03"]));
    await waitFor(() => expect(many.result.current.every((q) => q.isSuccess)).toBe(true));
  });

  it("useActivity, useActivitySummary and useGuardianSettings read their data", async () => {
    const activity = renderDataHook(() => useActivity({ kinds: ["setting-changed"] }));
    const summary = renderDataHook(() => useActivitySummary());
    const settings = renderDataHook(() => useGuardianSettings());
    await waitFor(() => expect(activity.result.current.isSuccess).toBe(true));
    await waitFor(() => expect(summary.result.current.isSuccess).toBe(true));
    await waitFor(() => expect(settings.result.current.isSuccess).toBe(true));
    expect(activity.result.current.data?.[0]?.actor).toBe("sam@acme.ai");
    expect(summary.result.current.data?.actionsTaken).toBe(5);
    expect(settings.result.current.data?.paused).toBe(false);
  });
});

describe("failures", () => {
  it("surfaces a network error after one retry", async () => {
    const { result } = renderDataHook(() => useBudget("project:llm-research"), "load-error");
    await waitFor(() => expect(result.current.isError).toBe(true), { timeout: 3000 });
    expect(isApiError(result.current.error, "network")).toBe(true);
    expect(result.current.failureCount).toBe(2);
  });

  it("retries only network errors, once", () => {
    expect(shouldRetry(0, new ApiError("network"))).toBe(true);
    expect(shouldRetry(1, new ApiError("network"))).toBe(false);
    expect(shouldRetry(0, new ApiError("invalid-response"))).toBe(false);
    expect(shouldRetry(0, new Error("bug"))).toBe(false);
  });
});

describe("queryKeys", () => {
  it("nests keys so a prefix refreshes everything under it", () => {
    expect(queryKeys.insights.detail("ins_19c").slice(0, 2)).toEqual([...queryKeys.insights.all]);
    expect(queryKeys.budget("project:a")).not.toEqual(queryKeys.budget("project:b"));
  });
});
