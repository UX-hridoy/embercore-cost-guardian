import { hasBudgetLimit } from "@/api";
import { createTestApi, type TestApi } from "@/api/mock/testing";

import { loadDashboardData } from "../../dashboard/model/test-data";
import type { BudgetReviewInput } from "./budget-input";
import { budgetReviewView } from "./budget-view";

/**
 * The budget review panel's words and figures, from each scenario
 * (Figma 03.1 to 03.4, edge cases C4 to C6, C11).
 */
const SECOND = 1000;
const MINUTE = 60 * SECOND;

async function viewOf(test: TestApi, scenario: string) {
  const data = await loadDashboardData(scenario, test);
  const { insight, action } = await test.api.getInsight("ins_20a");
  if (!hasBudgetLimit(data.budget)) throw new Error("Expected a budget");
  const input: BudgetReviewInput = {
    data,
    budget: data.budget,
    insight,
    action,
    stale: false,
    now: data.now,
  };
  return budgetReviewView(input);
}

describe("03.1 Budget review panel (monday-morning)", () => {
  it("shows the forecast, what drives spend, the proposed rule and its steps", async () => {
    const view = await viewOf(createTestApi(), "monday-morning");
    expect(view.phase).toBe("proposal");
    expect(view.header).toMatchObject({
      tone: "budget",
      eyebrow: "Spend Guardrails · Finding",
      title: "Budget runs out Wednesday afternoon",
      description: "At $31.20 an hour, November’s $10,000 is gone four days early.",
    });
    expect(view.header.chips.map((chip) => chip.label)).toEqual([
      "llm-research",
      "resets Dec 1",
      "set by sam@acme.ai",
    ]);
    expect(view.metrics.map((m) => [m.label, m.value])).toEqual([
      ["Spent", "$8,240.00"],
      ["Left of $10,000", "$1,760.00"],
      ["Runs out around", "Wed PM"],
    ]);
    expect(view.drivers.meta).toBe("4 clusters · $31.20/hr");
    expect(view.drivers.rows.map((r) => [r.name, r.perHour, r.note, r.tone])).toEqual([
      ["finetune-llama-70b", "$15.92/hr", "Pause target", "brand"],
      ["training-cluster-2", "$8.97/hr", "Idle 24 h", "wasted"],
      ["prod-inference", "$4.76/hr", "Protected", "brand"],
      ["eval-runner", "$1.55/hr", "Steady", "brand"],
    ]);
    expect(view.drivers.note).toBe(
      "Stopping idle training-cluster-2 instead moves this to Thursday.",
    );
    expect(view.rule?.heading).toBe("The rule Guardian proposes");
    expect(view.rule?.rows.map((r) => [r.label, r.value, r.amount])).toEqual([
      ["When", "Spend reaches $9,500, which is 95%", undefined],
      ["Stops", "finetune-llama-70b, gracefully", "$15.92/hr"],
      ["Resumes from", "Its last checkpoint, saved 12 min ago", undefined],
      ["Not kept", "Work since that checkpoint", undefined],
      ["Untouched", "prod-inference and all other clusters", undefined],
      ["Notifies", "Priya (priya@acme.ai), when the job is paused", undefined],
    ]);
    expect(view.rule?.notes).toEqual([]);
    expect(view.steps?.meta).toBe("about 6 minutes");
    expect(view.steps?.steps.map((s) => s.status)).toEqual([
      "at $9,500",
      "up to 5 min",
      "about 1 min",
      undefined,
    ]);
    expect(view.footer.note?.text).toBe(
      "Restartable from the last checkpoint. Nothing happens until spend reaches $9,500.",
    );
    expect(view.footer.actions.map((a) => a.kind)).toEqual(["approve", "close", "raise-budget"]);
  });
});

describe("03.2 No checkpoint (budget-day-no-checkpoint, C5)", () => {
  it("still proposes, with the strong caution, and says approving pauses at once", async () => {
    const view = await viewOf(
      createTestApi("budget-day-no-checkpoint"),
      "budget-day-no-checkpoint",
    );
    expect(view.rule?.rows.find((r) => r.label === "Resumes from")?.value).toBe("Unknown");
    expect(view.rule?.rows.find((r) => r.label === "Not kept")?.value).toBe(
      "Work since the job’s own last save",
    );
    expect(view.rule?.notes).toEqual([
      {
        tone: "warning",
        label: "No save point found",
        message:
          "Guardian can’t see where this job saves progress. Anything since its own last save is lost.",
      },
    ]);
    // Spend is past $9,500 in this scenario, so nothing waits: the words say so.
    expect(view.rule?.rows[0]?.value).toBe("Spend is already past $9,500, which is 95%");
    expect(view.footer.note).toEqual({
      tone: "warning",
      text: "Spend is already past $9,500, so approving pauses finetune-llama-70b now, after it saves.",
    });
  });
});

describe("03.2 No checkpoint at Monday's spend (budget-rule-no-checkpoint, C5)", () => {
  it("waits for $9,500 with the caution, as 03.2 draws it", async () => {
    const view = await viewOf(
      createTestApi("budget-rule-no-checkpoint"),
      "budget-rule-no-checkpoint",
    );
    expect(view.phase).toBe("proposal");
    expect(view.rule?.rows[0]?.value).toBe("Spend reaches $9,500, which is 95%");
    expect(view.rule?.rows.find((r) => r.label === "Resumes from")?.value).toBe("Unknown");
    expect(view.rule?.notes.map((note) => note.label)).toEqual(["No save point found"]);
    expect(view.rule?.rows.at(-1)).toMatchObject({
      label: "Notifies",
      value: "Priya (priya@acme.ai), when the job is paused",
    });
    expect(view.footer.note?.text).toContain("Nothing happens until spend reaches $9,500");
  });
});

describe("03.3 Pause rule on", () => {
  it("waits for $9,500 and can be turned off", async () => {
    const test = createTestApi();
    test.clock.advance(16 * MINUTE);
    await test.api.approveAction("act_57");
    const view = await viewOf(test, "monday-morning");
    expect(view.phase).toBe("rule-on");
    expect(view.header).toMatchObject({
      tone: "done",
      title: "The pause rule is on",
      description:
        "Guardian will tell you when spend reaches $9,500, then stop finetune-llama-70b gracefully.",
    });
    expect(view.metrics[2]).toEqual({ label: "Triggers around", value: "Wed 00:30" });
    expect(view.steps?.meta).toBe("waiting for $9,500");
    expect(view.footer.note?.text).toBe(
      "Approved by Sam at 08:20. You can turn it off at any time.",
    );
    expect(view.footer.actions.map((a) => a.kind)).toEqual(["close", "turn-off", "raise-budget"]);
  });
});

describe("03.4 Job paused by rule (budget-day)", () => {
  it("runs at once, then says what was paused, kept and lost, and how to resume", async () => {
    const test = createTestApi("budget-day");
    await test.api.approveAction("act_57");
    expect((await viewOf(test, "budget-day")).phase).toBe("running");

    test.clock.advance(250 * SECOND);
    const view = await viewOf(test, "budget-day");
    expect(view.phase).toBe("paused");
    expect(view.header.title).toBe("finetune-llama-70b was paused");
    expect(view.header.description).toBe(
      "Spend was past $9,500 when the rule was approved at 08:04. The job saved a checkpoint, then stopped.",
    );
    expect(view.drivers.heading).toBe("What is still running");
    expect(view.drivers.meta).toBe("3 clusters · $15.28/hr");
    expect(view.drivers.rows[0]).toMatchObject({
      name: "finetune-llama-70b",
      perHour: "$0.00/hr",
      note: "Paused 08:08",
    });
    expect(view.rule?.rows.map((r) => [r.label, r.value])).toEqual([
      ["When", "Spend was past $9,500 when the rule was approved"],
      ["Stopped", "finetune-llama-70b, after it saved"],
      ["Resumes from", "Its checkpoint, saved at 08:07"],
      ["Not kept", "About 1 minute of work"],
      ["Untouched", "prod-inference and all other clusters"],
      ["Notified", "Priya (priya@acme.ai), when the job was paused"],
    ]);
    expect(view.steps?.meta).toBe("took 4 min 10 s");
    expect(view.footer.note?.text).toBe(
      "Resuming would trigger the rule again. Raise the budget or stop something else first.",
    );
    expect(view.footer.actions).toEqual([
      { kind: "raise-budget", primary: true },
      { kind: "unavailable", label: "Resume job" },
      { kind: "link", label: "View in activity", target: "activity", variant: "ghost" },
    ]);
  });
});

describe("Over budget (over-budget, C6)", () => {
  it("says nothing was stopped, and only a person's approval pauses the job", async () => {
    const view = await viewOf(createTestApi("over-budget"), "over-budget");
    expect(view.header.title).toBe("Over budget by $12.40");
    expect(view.header.description).toBe(
      "Hard stop is off, so nothing was stopped. Everything is still running.",
    );
    expect(view.metrics).toEqual([
      { label: "Spent", value: "$10,012.40" },
      { label: "Over by", value: "$12.40", tone: "danger" },
      { label: "Hard stop", value: "Off" },
    ]);
    expect(view.footer.note?.text).toBe(
      "Hard stop is off, so nothing was stopped. Approving pauses finetune-llama-70b now, after it saves.",
    );
  });
});

describe("Budget raised (C11)", () => {
  it("shows the finding resolved once the forecast no longer reaches the limit", async () => {
    const test = createTestApi();
    await test.api.updateBudget("project:llm-research", { limit: 14_000 });
    const view = await viewOf(test, "monday-morning");
    expect(view.phase).toBe("closed");
    expect(view.header).toMatchObject({
      title: "Budget raised to $14,000",
      description: "The limit went from $10,000 to $14,000, so the forecast no longer reaches it.",
    });
    expect(view.metrics[2]).toEqual({ label: "Month ends around", value: "$13,230" });
    expect(view.rule).toBeNull();
    expect(view.drivers.rows[0]?.note).not.toBe("Pause target");
  });
});

describe("a pause rule Guardian called off (contract section 9, Phase 6)", () => {
  /** The view with the rule the panel remembers, as the action watch gives it. */
  async function cancelledView(test: TestApi) {
    const data = await loadDashboardData("monday-morning", test);
    const { insight } = await test.api.getInsight("ins_20a");
    const action = await test.api.getAction("act_57");
    if (!hasBudgetLimit(data.budget)) throw new Error("Expected a budget");
    return budgetReviewView({
      data,
      budget: data.budget,
      insight,
      action,
      stale: false,
      now: data.now,
    });
  }

  it("shows a rule cancelled by protection as the idle panel shows a cancelled re-check", async () => {
    const test = createTestApi();
    await test.api.approveAction("act_57");
    await test.api.setProtected("clu_03", true);
    const view = await cancelledView(test);
    expect(view.phase).toBe("cancelled");
    expect(view.header).toMatchObject({
      tone: "cancelled",
      eyebrow: "Spend Guardrails · Action cancelled",
      title: "Nothing was changed",
      description: "Protected. Guardian will not act. Nothing was changed.",
    });
    expect(view.rule).toBeNull();
    expect(view.steps).toMatchObject({ heading: "What happened", meta: "cancelled at step 1" });
    expect(view.footer.note).toEqual({
      tone: "success",
      text: "Nothing was changed. Guardian keeps watching.",
    });
    expect(view.drivers.rows.map((row) => row.note)).not.toContain("Pause target");
  });

  it("shows the re-check's reason when the data went stale before the trigger", async () => {
    const test = createTestApi();
    await test.api.approveAction("act_57");
    test.state.dataUpdatedAt = test.clock.now();
    test.clock.advance(48 * 60 * MINUTE);
    const view = await cancelledView(test);
    expect(view.phase).toBe("cancelled");
    expect(view.header.description).toMatch(/^Data is \d+ minutes old\. Nothing was changed\.$/);
  });
});
