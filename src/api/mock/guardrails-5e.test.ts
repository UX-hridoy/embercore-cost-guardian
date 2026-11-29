import { ApiError } from "../errors";
import { createTestApi } from "./testing";

/**
 * Phase 5e: what the Guardrails page (04.1 to 04.3) and the Activity page
 * (05.1, 05.2) need from the data layer: who protected a resource, the
 * "Suggest only" rule for deleting storage, and the activity log's actor
 * filter and paging.
 */
async function failure(call: Promise<unknown>): Promise<ApiError> {
  try {
    await call;
  } catch (error) {
    if (error instanceof ApiError) return error;
    throw error;
  }
  throw new Error("Expected the call to fail");
}

describe("protected resources (04.1)", () => {
  it("say who protected them: prod-inference by Sam, staging-inference by Maya", async () => {
    const { api } = createTestApi();
    const instances = await api.getInstances();
    const by = (name: string) => [
      ...new Set(instances.filter((i) => i.name === name).map((i) => i.protectedBy)),
    ];
    expect(by("prod-inference")).toEqual(["sam@acme.ai"]);
    expect(by("staging-inference")).toEqual(["maya@acme.ai"]);
    expect(by("eval-runner")).toEqual([null]);
  });

  it("records the person who protects a resource, and forgets them on removal", async () => {
    const { api } = createTestApi();
    expect(await api.setProtected("inst_e5a1", true)).toMatchObject({
      protected: true,
      protectedBy: "sam@acme.ai",
    });
    expect(await api.setProtected("clu_01", false)).toMatchObject({
      protected: false,
      protectedBy: null,
    });
    const settings = await api.getGuardianSettings();
    expect(settings.protectedResourceIds).toEqual(["clu_04", "inst_e5a1"]);
  });

  it("moves an open finding on a newly protected resource to Watching (A17)", async () => {
    const { api } = createTestApi();
    await api.setProtected("clu_02", true);
    expect((await api.getInsight("ins_19c")).insight).toMatchObject({
      status: "watching",
      blockedBy: "protected",
      proposedActionId: null,
    });
  });
});

describe("autonomy (04.1)", () => {
  it.each(["ask-first", "automatic"] as const)(
    "refuses %s for deleting storage: Suggest only, always",
    async (level) => {
      const { api } = createTestApi();
      const error = await failure(api.updateAutonomy("delete-storage", level));
      expect(error.kind).toBe("blocked-by-rule");
      expect(error.message).toBe("Deleting storage can’t be undone, so Guardian only suggests it.");
    },
  );

  it("changes another action type and logs it in the person's name", async () => {
    const { api } = createTestApi();
    expect(await api.updateAutonomy("snapshot-and-stop", "automatic")).toMatchObject({
      actionType: "snapshot-and-stop",
      level: "automatic",
    });
    const [latest] = await api.getActivity({ limit: 1 });
    expect(latest).toMatchObject({
      actor: "sam@acme.ai",
      kind: "setting-changed",
      message: "Sam switched “Stop idle GPUs” to Automatic",
    });
  });
});

describe("the activity log's filters (05.1, 05.2)", () => {
  it("keeps only one group of actors", async () => {
    const { api } = createTestApi();
    const people = await api.getActivity({ actor: "people", limit: 500 });
    expect(people.length).toBeGreaterThan(0);
    expect(people.every((event) => event.actor.includes("@"))).toBe(true);
    const guardian = await api.getActivity({ actor: "guardian", limit: 500 });
    expect(guardian.every((event) => event.actor === "guardian")).toBe(true);
    const all = await api.getActivity({ limit: 500 });
    const system = await api.getActivity({ actor: "system", limit: 500 });
    expect(people.length + guardian.length + system.length).toBe(all.length);
  });

  it("pages back with `before`, continuing exactly where the last page ended", async () => {
    const { api } = createTestApi();
    const all = await api.getActivity({ limit: 500 });
    const first = await api.getActivity({ limit: 5 });
    const second = await api.getActivity({ limit: 5, before: first.at(-1)?.id });
    expect([...first, ...second].map((event) => event.id)).toEqual(
      all.slice(0, 10).map((event) => event.id),
    );
  });

  it("refuses to page back from a row that does not exist", async () => {
    const { api } = createTestApi();
    expect((await failure(api.getActivity({ before: "evt_nope" }))).kind).toBe("not-found");
  });
});
