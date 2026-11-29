import type { TestApi } from "@/api/mock/testing";
import { createTestApi } from "@/api/mock/testing";

import type { ReviewInput } from "./review-input";
import { reviewView } from "./review-view";
import { snoozeOptions } from "./snooze-options";
import { stopToast } from "./stop-toast";

/**
 * The review panel's words and figures, worked out from real scenario
 * data at known moments (Figma 02.1 to 02.13).
 */
const SECOND = 1000;
const MINUTE = 60 * SECOND;

async function inputFor(test: TestApi, insightId: string, actionId?: string): Promise<ReviewInput> {
  const { insight, action } = await test.api.getInsight(insightId);
  const status = await test.api.getGuardianStatus();
  const instances = await test.api.getInstances();
  const first = instances.find((instance) => instance.id === insight.resourceIds[0]);
  const resource = first?.clusterId ?? first?.id ?? "";
  const readings = await test.api.getResourceReadings(resource, { hours: 48, points: 18 });
  const settings = await test.api.getGuardianSettings();
  const latest = first
    ? await test.api.getInstanceMetrics(first.id, { hours: 1, points: 12 })
    : null;
  const now = test.clock.now();
  return {
    insight,
    action: action ?? (actionId ? await test.api.getAction(actionId) : null),
    instances,
    readings,
    latest: latest?.readings.at(-1) ?? null,
    stale: status.state === "stale",
    dataAgeMs: now - Date.parse(status.dataUpdatedAt),
    currentUser: "sam@acme.ai",
    autonomy: settings.autonomy.find((s) => s.actionType === "snapshot-and-stop") ?? null,
    automaticRule: { by: "sam@acme.ai", at: "2025-11-12T10:30:00.000Z" },
    now,
  };
}

async function viewOf(test: TestApi, insightId = "ins_19c", actionId?: string) {
  const view = reviewView(await inputFor(test, insightId, actionId));
  if (!view) throw new Error("Expected a view");
  return view;
}

describe("review panel, proposal (02.1)", () => {
  it("words the header, figures and signals as drawn", async () => {
    const view = await viewOf(createTestApi());
    expect(view.phase).toBe("proposal");
    expect(view.header).toMatchObject({
      tone: "waste",
      eyebrow: "Idle Watchdog · Finding",
      title: "3 H100s look idle",
      description:
        "training-cluster-2 finished its job on Sunday at 08:10 and has done nothing since.",
      chips: [
        { kind: "owner", label: "maya@acme.ai", initial: "M" },
        { kind: "region", label: "us-east" },
        { kind: "capacity", label: "on-demand" },
      ],
    });
    expect(view.metrics.map((m) => [m.label, m.value])).toEqual([
      ["Wasted so far", "$214.20"],
      ["Max saving / day", "$214.88"],
      ["Confidence", "High"],
    ]);
    expect(view.evidence?.agreement).toBe("5 of 5 signals agree");
    expect(view.evidence?.rows.map((r) => [r.name, r.now, r.rule, r.state])).toEqual([
      ["GPU use", "4%", "under 10%", "idle"],
      ["GPU memory", "1.2 GB, flat", "not changing", "idle"],
      ["CPU", "2%", "under 5%", "idle"],
      ["Network", "0.1 MB/s", "under 1 MB/s", "idle"],
      ["Last activity", "24 h ago", "over 2 h ago", "idle"],
    ]);
    expect(view.evidence?.rows[0]?.values).toHaveLength(18);
    expect(view.evidence?.rows[4]?.values).toBeUndefined();
  });

  it("lists what will change, with honest words", async () => {
    const view = await viewOf(createTestApi());
    expect(view.changes?.rows.map((r) => [r.label, r.value, r.amount])).toEqual([
      ["Stops", "3 × H100 in training-cluster-2", "$8.97/hr"],
      ["Keeps", "A snapshot of the 80 GB disk. All files are kept", "$0.40/day"],
      ["Not kept", "Programs running in memory. They start fresh after a restart", undefined],
      ["Saves", "If it stays idle, net of snapshot storage", "up to $214.88/day"],
      ["Untouched", "finetune-llama-70b, prod-inference and all other clusters", undefined],
      ["Notifies", "Maya (maya@acme.ai), when the stop is done", undefined],
    ]);
    expect(view.steps?.meta).toBe("about 3 minutes");
    expect(view.steps?.steps.map((s) => [s.text, s.status])).toEqual([
      ["Re-check that it is still idle", "a few seconds"],
      ["Take a snapshot of the disk", "about 2 min"],
      ["Stop the 3 instances, only if the snapshot succeeds", "about 1 min"],
      ["Confirm billing has stopped and log the action", undefined],
    ]);
    expect(view.footer.note?.text).toBe(
      "Restartable. Files are kept; running programs are not. Undo is guaranteed for 10 minutes. After that, restart when H100s are available.",
    );
    expect(view.footer.actions.map((a) => a.kind)).toEqual(["approve", "close", "more"]);
    const text = JSON.stringify(view).toLowerCase();
    expect(text).not.toContain("reversible");
    expect(text).not.toMatch(/\d+%\s*(sure|confiden)/);
  });

  it("disables approving on stale data and says why (A12)", async () => {
    const view = await viewOf(createTestApi("stale-data"));
    expect(view.footer.actions[0]).toMatchObject({ kind: "approve", disabled: true });
    expect(view.footer.note).toMatchObject({ tone: "warning" });
    expect(view.footer.note?.text).toMatch(/^Data is 12 minutes old/);
  });
});

describe("review panel, variants", () => {
  it("medium confidence names the disagreeing signal (02.9, A2)", async () => {
    const view = await viewOf(createTestApi("medium-confidence"));
    expect(view.header.description).toBe(
      "training-cluster-2 finished its job on Sunday, but its network is still moving data.",
    );
    expect(view.evidence?.agreement).toBe("4 of 5 signals agree");
    expect(view.evidence?.rows[3]).toMatchObject({ now: "4.2 MB/s", state: "not-idle" });
    expect(view.evidence?.note).toEqual({
      tone: "warning",
      label: "Check first",
      message: "Something may still be uploading or downloading. Ask Maya before you stop it.",
    });
    expect(view.metrics[2]?.value).toBe("Medium");
  });

  it("low confidence proposes nothing and says why (02.10, A3)", async () => {
    const view = await viewOf(createTestApi("busy-gpu"), "ins_31e");
    expect(view.phase).toBe("watching");
    expect(view.header.tone).toBe("info");
    expect(view.header.description).toBe(
      "eval-runner is using little GPU, but its CPU and network are working hard.",
    );
    expect(view.metrics.map((m) => [m.label, m.value])).toEqual([
      ["Counted as waste", "$0.00"],
      ["Cost per hour", "$1.55"],
      ["Confidence", "Low"],
    ]);
    expect(view.evidence?.agreement).toBe("1 of 5 signals agree");
    expect(view.evidence?.note?.label).toBe("No action proposed");
    expect(view.steps).toBeNull();
    expect(view.changes).toBeNull();
    expect(view.footer.note?.text).toBe("Guardian never proposes a stop on low confidence.");
    expect(view.footer.actions.map((a) => a.kind)).toEqual(["close", "protect"]);
  });

  it("limited signals caps confidence and counts readable signals (02.11, A11)", async () => {
    const view = await viewOf(createTestApi("limited-signals"));
    expect(view.evidence?.agreement).toBe("4 of 4 readable signals agree");
    expect(view.evidence?.rows[4]).toMatchObject({
      now: "Unavailable",
      rule: "needs the helper",
      state: "unavailable",
    });
    expect(view.evidence?.note?.label).toBe("Limited signals");
    expect(view.header.description).toBe(
      "training-cluster-2 looks idle, but one signal can’t be read on this machine.",
    );
  });

  it("scratch disk warns before approval (02.12, B7)", async () => {
    const view = await viewOf(createTestApi("scratch-disk"));
    expect(view.changes?.rows[2]?.value).toBe(
      "Programs running in memory, and 340 GB on the scratch disk",
    );
    expect(view.changes?.notes[0]).toMatchObject({ label: "Scratch disk will be erased" });
    expect(view.footer.note?.text).toMatch(/^Restartable, but the scratch disk is not kept/);
  });

  it("unused commitment shows no saving and no stop (02.13, B13)", async () => {
    const view = await viewOf(createTestApi("reserved-and-spot"), "ins_51r");
    expect(view.phase).toBe("commitment");
    expect(view.metrics.map((m) => [m.label, m.value])).toEqual([
      ["Unused so far", "$172.80"],
      ["Stopping saves", "$0.00"],
      ["Confidence", "High"],
    ]);
    expect(view.changes?.heading).toBe("What you can do");
    expect(view.footer.actions.some((a) => a.kind === "approve")).toBe(false);
  });

  it("spot capacity carries the price caution (B14)", async () => {
    const view = await viewOf(createTestApi("reserved-and-spot"), "ins_52s");
    expect(view.phase).toBe("proposal");
    expect(view.changes?.notes.map((n) => n.message)).toContain(
      "Spot price may be different when you restart.",
    );
  });
});

describe("review panel, the stop and its undo (02.2 to 02.8)", () => {
  it("shows the steps advancing while it runs (02.2)", async () => {
    const test = createTestApi();
    await test.api.approveAction("act_55");
    test.clock.advance(130 * SECOND);
    const view = await viewOf(test);
    expect(view.phase).toBe("running");
    expect(view.header.title).toBe("Stopping 3 idle H100s");
    expect(view.metrics[2]).toEqual({ label: "Started", value: "08:04" });
    expect(view.steps?.meta).toBe("step 3 of 4");
    expect(view.steps?.steps.map((s) => [s.state, s.status])).toEqual([
      ["done", undefined],
      ["done", undefined],
      ["active", undefined],
      ["pending", "Waiting"],
    ]);
    expect(view.steps?.live).toBe(true);
    expect(view.footer.note).toMatchObject({ lead: "Snapshot is safe." });
    expect(view.footer.actions[0]).toEqual({ kind: "working", label: "Stopping" });
  });

  it("is done with the undo window counting down (02.3)", async () => {
    const test = createTestApi();
    await test.api.approveAction("act_55");
    test.clock.advance(170 * SECOND);
    const view = await viewOf(test);
    expect(view.phase).toBe("done");
    expect(view.header.title).toBe("3 H100s stopped");
    expect(view.header.description).toBe(
      "training-cluster-2 was stopped at 08:06 after a snapshot. Billing for it has ended.",
    );
    expect(view.metrics[2]).toEqual({ label: "Undo window", value: "9:58" });
    expect(view.steps?.meta).toBe("took 2 min 48 s");
    expect(view.footer.actions[1]).toEqual({ kind: "undo", label: "Undo · 9:58" });
    expect(
      stopToast({ stoppedTitle: view.stoppedTitle }, await test.api.getAction("act_55")),
    ).toEqual({
      title: "3 H100s stopped",
      detail: "Snapshot saved. Saving up to $214.88 a day.",
    });
  });

  it("says the undo has ended once the window closes (02.7, B11)", async () => {
    const test = createTestApi();
    await test.api.approveAction("act_55");
    test.clock.advance(168 * SECOND + 11 * MINUTE);
    const view = await viewOf(test);
    expect(view.metrics[2]?.value).toBe("Closed");
    expect(view.header.description).toMatch(/The 10-minute undo has ended\.$/);
    expect(view.footer.note?.text).toBe(
      "The held GPUs were released at 08:16. Restart from the snapshot when H100s are available.",
    );
    expect(view.footer.actions.map((a) => a.kind)).toEqual(["close", "link", "link"]);
  });

  it("restarts, then runs again, after Undo (02.5, 02.6)", async () => {
    const test = createTestApi();
    await test.api.approveAction("act_55");
    test.clock.advance(168 * SECOND + 6 * MINUTE);
    await test.api.undoAction("act_55");
    test.clock.advance(50 * SECOND);
    let view = await viewOf(test, "ins_19c", "act_55");
    expect(view.phase).toBe("undoing");
    expect(view.header.title).toBe("Restarting 3 H100s");
    expect(view.metrics.map((m) => m.label)).toEqual([
      "Was stopped for",
      "Billing resumes",
      "Started",
    ]);
    expect(view.metrics[0]?.value).toBe("6 min");
    expect(view.steps?.meta).toBe("step 2 of 3");

    test.clock.advance(60 * SECOND);
    view = await viewOf(test, "ins_19c", "act_55");
    expect(view.phase).toBe("undone");
    expect(view.header.title).toBe("training-cluster-2 is running again");
    expect(view.steps?.meta).toBe("took 1 min 40 s");
    expect(view.footer.note?.text).toBe(
      "Programs were not restored. Reopen notebooks and restart jobs yourself.",
    );
  });

  it("is worded as automatic when Guardian acted on its own (02.8, D5)", async () => {
    const view = await viewOf(createTestApi("automatic-overnight"));
    expect(view.phase).toBe("done");
    expect(view.header.eyebrow).toBe("Idle Watchdog · Done automatically");
    expect(view.header.title).toBe("3 H100s stopped automatically");
    expect(view.header.description).toBe(
      "Guardian stopped training-cluster-2 at 03:12 under your rule. Nobody was asked.",
    );
    expect(view.steps?.meta).toBe("at 03:12 · took 2 min 51 s");
    expect(view.stepsNote?.message).toBe(
      "Sam switched “Stop idle GPUs” to Automatic on 12 Nov. It applies to high confidence only, never to protected resources.",
    );
    expect(view.footer.note?.text).toMatch(/^The undo window closed at 03:24/);
  });

  it("drops the snapshot from a stop without one (02.17, B5)", async () => {
    const test = createTestApi();
    await test.api.approveAction("act_55", { withoutSnapshot: true });
    test.clock.advance(60 * SECOND);
    const view = await viewOf(test);
    expect(view.changes?.rows[1]?.value).toBe("The disk stays attached. No snapshot is taken");
    expect(view.changes?.rows[3]?.amount).toBe("up to $215.28/day");
    expect(view.header.description).toMatch(/without a snapshot/);
  });
});

describe("review panel, failure states (5d: 02.14 to 02.19)", () => {
  it("02.14 Re-check failed (raced): busy again, nothing changed", async () => {
    const test = createTestApi("raced");
    await test.api.approveAction("act_55");
    test.clock.advance(10 * SECOND);
    const view = await viewOf(test, "ins_19c", "act_55");
    expect(view.phase).toBe("cancelled");
    expect(view.header).toMatchObject({
      tone: "cancelled",
      eyebrow: "Idle Watchdog · Action cancelled",
      title: "It became busy, so nothing was stopped",
      description: "It became busy 40 seconds ago. Nothing was changed.",
    });
    // No reading covers the new work yet: since when it is busy instead of a stale percentage.
    expect(view.metrics.map((m) => [m.label, m.value])).toEqual([
      ["Wasted so far", "$214.20"],
      ["Busy since", "08:03"],
      ["Stopped", "0 of 3"],
    ]);
    expect(view.steps?.meta).toBe("cancelled at step 1");
    expect(view.steps?.steps.map((s) => s.status)).toEqual([
      "Busy again",
      "Not started",
      "Not started",
      "Not started",
    ]);
    expect(view.stepsNote).toEqual({
      tone: "warning",
      label: "What changed",
      message: "It started working again at 08:03. A new job was started by maya@acme.ai.",
    });
    expect(view.changes).toBeNull();
    expect(view.footer.note?.text).toBe(
      "Nothing was changed. Guardian keeps watching this cluster.",
    );

    // Once a reading covers the new job, the figure is its GPU use (86% in 02.14).
    test.clock.advance(10 * 60 * SECOND);
    const later = await viewOf(test, "ins_19c", "act_55");
    expect(later.metrics[1]?.label).toBe("GPU use now");
    expect(Number.parseInt(later.metrics[1]?.value ?? "", 10)).toBeGreaterThanOrEqual(83);
    expect(later.stepsNote?.message).toMatch(/^GPU use rose to \d+% at 08:03\./);
  });

  it("02.15 Already stopped (raced-teammate): by Priya, total wasted", async () => {
    const test = createTestApi("raced-teammate");
    await test.api.approveAction("act_55");
    test.clock.advance(10 * SECOND);
    const view = await viewOf(test, "ins_19c", "act_55");
    expect(view.header.title).toBe("Already stopped by Priya");
    expect(view.header.description).toBe("Already stopped by Priya 4 minutes ago.");
    expect(view.metrics.map((m) => [m.label, m.value])).toEqual([
      ["Wasted in total", "$214.20"],
      ["Costing now", "$0.00/hr"],
      ["Stopped", "3 of 3"],
    ]);
    expect(view.steps?.steps[0]?.status).toBe("Not needed");
    expect(view.stepsNote).toMatchObject({ tone: "info", label: "What changed" });
    expect(view.stepsNote?.message).toMatch(
      /^Stopped from the Instances page at \d\d:\d\d, with a snapshot\.$/,
    );
    expect(view.footer.note?.text).toBe("Guardian changed nothing. The finding is now closed.");
  });

  it("02.16 Snapshot failed: nothing stopped, still billing, Retry snapshot", async () => {
    const test = createTestApi("snapshot-failure");
    await test.api.approveAction("act_55");
    test.clock.advance(60 * SECOND);
    const view = await viewOf(test, "ins_19c", "act_55");
    expect(view.phase).toBe("failed");
    expect(view.header).toMatchObject({
      tone: "failed",
      title: "Snapshot failed, so nothing was stopped",
      description:
        "The 3 H100s are still running and still billed. Your data has not been touched.",
    });
    expect(view.metrics.map((m) => [m.label, m.value])).toEqual([
      ["Wasted so far", expect.stringMatching(/^\$214\.\d\d$/)],
      ["Still costing", "$8.97/hr"],
      ["Stopped", "0 of 3"],
    ]);
    expect(view.steps?.meta).toBe("stopped at step 2");
    expect(view.stepsNote).toEqual({
      tone: "danger",
      label: "Error",
      message:
        "Snapshot storage in us-east is full (SNAP-409). Free up space or raise the storage limit, then retry.",
    });
    expect(view.changes?.heading).toBe("What would change");
    expect(view.changes?.rows.map((r) => r.label)).toEqual([
      "Stops",
      "Keeps",
      "Not kept",
      "Saves",
      "Untouched",
    ]);
    expect(view.footer.actions).toEqual([
      { kind: "retry", label: "Retry snapshot", disabled: false },
      { kind: "close", label: "Close", primary: false },
      { kind: "retry-without-snapshot" },
    ]);
  });

  it("02.18 Stop failed: snapshot kept, still running, Retry stop", async () => {
    const test = createTestApi("stop-failed");
    await test.api.approveAction("act_55");
    test.clock.advance(5 * 60 * SECOND);
    const view = await viewOf(test, "ins_19c", "act_55");
    expect(view.header.title).toBe("Couldn’t stop. Still running");
    expect(view.header.description).toBe(
      "The snapshot is saved, but the 3 H100s did not shut down. They are still billed.",
    );
    expect(view.steps?.meta).toBe("stopped at step 3");
    expect(view.changes?.heading).toBe("Where things stand");
    expect(view.changes?.rows.map((r) => [r.label, r.value, r.amount])).toEqual([
      ["Running", "3 × H100 in training-cluster-2", "$8.97/hr"],
      ["Saved", "A snapshot of the 80 GB disk", "$0.40/day"],
    ]);
    expect(view.footer.note?.text).toBe("Still running and still billed. Your snapshot is safe.");
    expect(view.footer.actions[0]).toEqual({ kind: "retry", label: "Retry stop", disabled: false });
    expect(view.footer.actions[2]).toMatchObject({ label: "Contact support", target: "support" });
  });

  it("02.19 Undo failed: still stopped, snapshot safe, Retry restart while the window is open", async () => {
    const test = createTestApi("undo-failed");
    await test.api.approveAction("act_55");
    test.clock.advance(3 * 60 * SECOND);
    await test.api.undoAction("act_55");
    test.clock.advance(30 * SECOND);
    const view = await viewOf(test, "ins_19c", "act_55");
    expect(view.phase).toBe("failed");
    expect(view.header).toMatchObject({
      eyebrow: "Idle Watchdog · Undo failed",
      title: "Couldn’t restart. Your snapshot is safe",
      description: "training-cluster-2 is still stopped and is not being billed.",
    });
    expect(view.metrics.map((m) => m.label)).toEqual(["Stopped for", "Costing now", "Restarted"]);
    expect(view.metrics.slice(1).map((m) => m.value)).toEqual(["$0.00/hr", "0 of 3"]);
    expect(view.steps?.meta).toBe("stopped at step 2");
    expect(view.changes?.heading).toBe("What comes back");
    expect(view.footer.actions[0]).toEqual({
      kind: "retry",
      label: "Retry restart",
      disabled: false,
    });

    test.clock.advance(10 * 60 * SECOND);
    const closed = await viewOf(test, "ins_19c", "act_55");
    expect(closed.footer.actions[1]).toMatchObject({ label: "Restart from snapshot" });
  });
});

describe("review panel, Part 1 data (5d)", () => {
  it("names who made the last API call (02.1)", async () => {
    const view = await viewOf(createTestApi());
    expect(view.evidence?.summary).toBe(
      "All five have agreed for 24 hours. The last API call came from maya@acme.ai on Sunday at 08:12.",
    );
  });

  it("says until when capacity is reserved, and which job is queued (02.13)", async () => {
    const view = await viewOf(createTestApi("reserved-and-spot"), "ins_51r");
    expect(view.header.chips[2]).toEqual({ kind: "capacity", label: "reserved until Mar 2027" });
    expect(view.changes?.rows[0]?.value).toBe("Move a waiting job here. sweep-runner-2 is queued");
  });
});

describe("snooze choices (06.1)", () => {
  it("shows the exact end of each choice", () => {
    const now = Date.UTC(2025, 10, 24, 8, 4);
    expect(snoozeOptions(now).map((o) => [o.label, o.when])).toEqual([
      ["In 1 hour", "09:04"],
      ["Tomorrow morning", "Tue 08:00"],
      ["In 1 week", "Mon 1 Dec"],
    ]);
  });
});
