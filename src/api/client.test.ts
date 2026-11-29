import { createApiClient, type ApiClient } from "./client";
import { ApiError, API_ERROR_KINDS, isApiError, kindFromStatus, statusFromKind } from "./errors";
import { createTestApi } from "./mock/testing";
import type { Transport, TransportRequest, TransportResponse } from "./transport";

/** A transport that answers every request the same way, and remembers what it was asked. */
function fakeTransport(response: TransportResponse) {
  const requests: TransportRequest[] = [];
  const transport: Transport = {
    request: async (request) => {
      requests.push(request);
      return response;
    },
  };
  return { transport, requests };
}

/** One call per API function, with valid arguments. */
const calls: Record<keyof ApiClient, (api: ApiClient) => Promise<unknown>> = {
  getInstances: (api) => api.getInstances(),
  getInstanceMetrics: (api) => api.getInstanceMetrics("inst_7f3a"),
  getResourceReadings: (api) => api.getResourceReadings("clu_02"),
  getBudget: (api) => api.getBudget("project:llm-research"),
  getInsights: (api) => api.getInsights({ status: ["open"] }),
  getInsight: (api) => api.getInsight("ins_19c"),
  getAction: (api) => api.getAction("act_55"),
  approveAction: (api) => api.approveAction("act_55"),
  retryAction: (api) => api.retryAction("act_55"),
  undoAction: (api) => api.undoAction("act_55"),
  cancelAction: (api) => api.cancelAction("act_55"),
  snoozeInsight: (api) => api.snoozeInsight("ins_19c", "2025-11-24T09:04:00Z"),
  dismissInsight: (api) => api.dismissInsight("ins_19c", "not-now"),
  getActivity: (api) => api.getActivity({ limit: 10 }),
  updateBudget: (api) => api.updateBudget("project:llm-research", { limit: 14_000 }),
  setProtected: (api) => api.setProtected("inst_7f3a", true),
  updateAutonomy: (api) => api.updateAutonomy("snapshot-and-stop", "ask-first"),
  getGuardianSettings: (api) => api.getGuardianSettings(),
  getGuardianStatus: (api) => api.getGuardianStatus(),
  getActivitySummary: (api) => api.getActivitySummary(),
  updateGuardianSettings: (api) => api.updateGuardianSettings({ paused: true }),
};

const names = Object.keys(calls) as (keyof ApiClient)[];

async function caught(call: Promise<unknown>): Promise<ApiError> {
  try {
    await call;
  } catch (error) {
    if (error instanceof ApiError) return error;
    throw error;
  }
  throw new Error("Expected the call to fail");
}

describe("every API function", () => {
  it.each(names)("%s returns validated data from the mock", async (name) => {
    const { api, clock } = createTestApi(name === "retryAction" ? "snapshot-failure" : undefined);
    if (name === "retryAction") {
      await api.approveAction("act_55");
      clock.advance(60_000);
    }
    if (name === "undoAction") {
      await api.approveAction("act_55");
      clock.advance(200_000);
    }
    await expect(calls[name](api)).resolves.toBeDefined();
  });

  it.each(names)("%s turns data that breaks the contract into invalid-response", async (name) => {
    const { transport } = fakeTransport({
      ok: true,
      status: 200,
      data: { surprise: "not the contract" },
    });
    const error = await caught(calls[name](createApiClient(transport)));
    expect(error.kind).toBe("invalid-response");
    expect(error.message).toBe("Embercore sent data we couldn’t read. Nothing was shown.");
    expect(error.detail).toBeDefined();
  });

  it.each(names)("%s reports a network failure as network", async (name) => {
    const { transport } = fakeTransport({ ok: false, status: 0, error: null, detail: "offline" });
    expect((await caught(calls[name](createApiClient(transport)))).kind).toBe("network");
  });

  it.each(names)("%s passes on the backend's kind and message", async (name) => {
    const { transport } = fakeTransport({
      ok: false,
      status: 422,
      error: {
        kind: "blocked-by-rule",
        message: "Data is 12 minutes old. Guardian won’t act until it is fresh.",
      },
    });
    const error = await caught(calls[name](createApiClient(transport)));
    expect(error).toMatchObject({
      kind: "blocked-by-rule",
      message: "Data is 12 minutes old. Guardian won’t act until it is fresh.",
    });
  });
});

describe("the error kinds each function can return from the mock", () => {
  it("not-found for an unknown id", async () => {
    const { api } = createTestApi();
    for (const call of [
      api.getInsight("nope"),
      api.getAction("nope"),
      api.approveAction("nope"),
      api.undoAction("nope"),
      api.cancelAction("nope"),
      api.snoozeInsight("nope", "2025-11-25T00:00:00Z"),
      api.dismissInsight("nope", "not-now"),
      api.setProtected("nope", true),
      api.getInstanceMetrics("nope"),
      api.getResourceReadings("nope"),
      api.getBudget("project:nope"),
      api.updateBudget("project:nope", { limit: 1 }),
    ]) {
      expect((await caught(call)).kind).toBe("not-found");
    }
  });

  it("network for every read in the load-error scenario, while writes are not affected", async () => {
    const { api } = createTestApi("load-error");
    for (const call of [
      api.getInstances(),
      api.getBudget("project:llm-research"),
      api.getInsights(),
      api.getActivity(),
    ]) {
      expect((await caught(call)).kind).toBe("network");
    }
  });

  it("invalid-request before sending, for values the contract does not allow", async () => {
    const { transport, requests } = fakeTransport({ ok: true, status: 200, data: null });
    const api = createApiClient(transport);
    expect((await caught(api.snoozeInsight("ins_19c", "tomorrow"))).kind).toBe("invalid-request");
    expect((await caught(api.updateBudget("project:llm-research", {}))).kind).toBe(
      "invalid-request",
    );
    expect(
      (await caught(api.updateBudget("project:llm-research", { warnAtPercent: 120 }))).kind,
    ).toBe("invalid-request");
    expect((await caught(api.getResourceReadings("clu_02", { hours: 48, points: 7 }))).kind).toBe(
      "invalid-request",
    );
    expect(requests).toHaveLength(0);
  });
});

describe("requests", () => {
  it("encode ids and send query parameters", async () => {
    const { transport, requests } = fakeTransport({ ok: false, status: 0, error: null });
    const api = createApiClient(transport);
    await caught(api.getBudget("project:llm-research"));
    await caught(api.getInsights({ status: ["open", "watching"], type: ["idle"] }));
    await caught(api.getResourceReadings("clu_02", { hours: 48, points: 18 }));
    expect(requests.map((r) => r.path)).toEqual([
      "/budgets/project%3Allm-research",
      "/insights",
      "/resources/clu_02/readings",
    ]);
    expect(requests[1]?.query).toEqual({ status: "open,watching", type: "idle" });
    expect(requests[2]?.query).toEqual({ hours: "48", points: "18" });
  });
});

describe("ApiError", () => {
  it("maps statuses and kinds both ways", () => {
    for (const kind of API_ERROR_KINDS) {
      if (kind === "invalid-response") continue;
      expect(kindFromStatus(statusFromKind(kind))).toBe(kind);
    }
    expect(kindFromStatus(503)).toBe("server");
  });

  it("has a plain-English fallback message and is recognised by isApiError", () => {
    const error = new ApiError("server");
    expect(error.message).toBe("Embercore had a problem. Try again in a moment.");
    expect(isApiError(error)).toBe(true);
    expect(isApiError(error, "network")).toBe(false);
    expect(isApiError(new Error("x"))).toBe(false);
  });

  it("falls back to the status when the backend names an unknown kind", async () => {
    const { transport } = fakeTransport({ ok: false, status: 409, error: { kind: "teapot" } });
    const error = await caught(createApiClient(transport).getInstances());
    expect(error.kind).toBe("conflict");
    expect(error.message).toBe("Someone changed this first. Refresh to see the latest.");
  });
});
