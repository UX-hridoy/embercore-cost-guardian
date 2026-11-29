import { act, waitFor } from "@testing-library/react";

import { renderDataHook } from "../test-utils";
import { queryKeys } from "./query-keys";
import { useActions } from "./use-actions";
import { useUpdateGuardianSettings } from "./use-update-guardian-settings";

describe("useActions", () => {
  it("reads several actions at once: who approved each stop", async () => {
    const { result } = renderDataHook(() => useActions(["act_d01", "act_d02"]));
    await waitFor(() => expect(result.current.every((query) => query.isSuccess)).toBe(true));
    expect(result.current.map((query) => query.data?.approvedBy)).toEqual(["sam@acme.ai", null]);
  });
});

describe("useUpdateGuardianSettings", () => {
  it("resumes Guardian and refreshes the status it changed", async () => {
    const { result, queryClient } = renderDataHook(() => useUpdateGuardianSettings(), "paused");
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");
    await act(() => result.current.mutateAsync({ paused: false }));
    expect(queryClient.getQueryData(queryKeys.settings())).toMatchObject({ paused: false });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.status() });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.insights.all });
  });
});
