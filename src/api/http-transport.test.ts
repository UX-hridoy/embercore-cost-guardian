import { buildUrl, createHttpTransport } from "./http-transport";

describe("the HTTP transport", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("builds URLs from the base, the path and the query", () => {
    expect(
      buildUrl("https://api.example.test/", {
        method: "GET",
        path: "/insights",
        query: { status: "open" },
      }),
    ).toBe("https://api.example.test/insights?status=open");
    expect(buildUrl("", { method: "GET", path: "/instances" })).toBe("/instances");
  });

  it("sends cookies and JSON only: no tokens or keys", async () => {
    const fetchMock = vi.fn(
      async () => new Response(JSON.stringify({ id: "act_55" }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const response = await createHttpTransport("https://api.example.test").request({
      method: "POST",
      path: "/insights/ins_19c/snooze",
      body: { until: "2025-11-24T09:04:00Z" },
    });
    expect(response).toEqual({ ok: true, status: 200, data: { id: "act_55" } });
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(init.credentials).toBe("include");
    expect(init.headers).toEqual({
      Accept: "application/json",
      "Content-Type": "application/json",
    });
    expect(init.body).toBe(JSON.stringify({ until: "2025-11-24T09:04:00Z" }));
  });

  it("reports a failure status with the backend's error body", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ error: { kind: "conflict", message: "Taken" } }), {
            status: 409,
          }),
      ),
    );
    const response = await createHttpTransport("").request({
      method: "POST",
      path: "/actions/a/approve",
    });
    expect(response).toMatchObject({
      ok: false,
      status: 409,
      error: { kind: "conflict", message: "Taken" },
    });
  });

  it("reports an unreachable backend as status 0 instead of throwing", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Promise.reject(new TypeError("Failed to fetch"))),
    );
    const response = await createHttpTransport("").request({ method: "GET", path: "/instances" });
    expect(response).toMatchObject({
      ok: false,
      status: 0,
      error: null,
      detail: "Failed to fetch",
    });
  });
});
