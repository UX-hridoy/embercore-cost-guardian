import { createTestApi } from "@/api/mock/testing";

import { budgetCardView } from "./budget-card";
import { listChanges, planSave, savedDetail, unsavedMessage } from "./changes";
import { draftFromSaved, type GuardrailsDraft } from "./draft";
import { levelOptions } from "./options";
import { protectedRows, protectOptions, searchOptions } from "./protected";
import { checkBudgetFields } from "./validation";

/**
 * The Guardrails page's words, checks and save plan, from real scenario
 * data (Figma 04.1 to 04.3, board 06.1).
 */
const SCOPE = "project:llm-research";
const names = (id: string) => ({ clu_03: "finetune-llama-70b" })[id] ?? id;

async function monday(scenario = "monday-morning") {
  const test = createTestApi(scenario);
  const budget = await test.api.getBudget(SCOPE);
  const settings = await test.api.getGuardianSettings();
  const instances = await test.api.getInstances();
  const insights = await test.api.getInsights();
  return { test, budget, settings, instances, insights, saved: draftFromSaved(budget, settings) };
}

const typed = (saved: GuardrailsDraft, change: Partial<GuardrailsDraft>) => ({
  ...saved,
  ...change,
});

describe("the draft (04.1)", () => {
  it("starts as the saved values, as 04.1 shows them", async () => {
    const { saved } = await monday();
    expect(saved).toMatchObject({
      limit: "$10,000",
      warn: "80%",
      pause: "95%",
      hardStop: false,
      paused: false,
      idleRule: { idleForHours: 2, muteDays: 7, staleAfterMinutes: 10 },
      protectedIds: ["clu_01", "clu_04"],
    });
    expect(saved.autonomy.map((entry) => entry.level)).toEqual([
      "ask-first",
      "ask-first",
      "suggest-only",
      "automatic",
    ]);
  });

  it("starts with an empty limit and the drawn thresholds when no budget is set (C1)", async () => {
    const { saved } = await monday("no-budget");
    expect(saved).toMatchObject({ limit: "", warn: "80%", pause: "95%" });
  });
});

describe("checking the typed fields (04.2, Zod)", () => {
  const fields = { limit: "$10,000", warn: "80%", pause: "95%" };
  const check = (change: Partial<typeof fields>, hasBudget = true, thresholdsChanged = false) =>
    checkBudgetFields({ ...fields, ...change }, { hasBudget, thresholdsChanged });

  it("accepts the drawn values, with or without the signs", () => {
    expect(check({}).values).toEqual({ limit: 10_000, warn: 80, pause: 95 });
    expect(check({ limit: "14000", warn: "85", pause: " 96 % " }).values).toEqual({
      limit: 14_000,
      warn: 85,
      pause: 96,
    });
  });

  it("keeps the warning below the pause point, as 04.2 words it", () => {
    expect(check({ warn: "120%" }).errors).toEqual({ warn: "Must be below 95%." });
    expect(check({ warn: "95%" }).errors).toEqual({ warn: "Must be below 95%." });
    expect(check({ warn: "120%" }).values).toBeNull();
  });

  it("keeps the pause point at 100% or less, and above 0%", () => {
    expect(check({ pause: "101%" }).errors.pause).toBe("Must be 100% or less.");
    expect(check({ pause: "0%" }).errors.pause).toBe("Must be more than 0%.");
    expect(check({ pause: "100%" }).errors).toEqual({});
  });

  it("asks for whole dollars above $0", () => {
    expect(check({ limit: "$10,000.50" }).errors.limit).toBe("Enter whole dollars, like $10,000.");
    expect(check({ limit: "ten" }).errors.limit).toBe("Enter whole dollars, like $10,000.");
    expect(check({ limit: "$0" }).errors.limit).toBe("Must be more than $0.");
    expect(check({ limit: "" }).errors.limit).toBe("Enter a monthly limit.");
    expect(check({ warn: "80.5%" }).errors.warn).toBe("Enter a whole percentage, like 80%.");
  });

  it("allows an empty limit with no budget, until a threshold changes", () => {
    expect(check({ limit: "" }, false).values).toEqual({ limit: null, warn: 80, pause: 95 });
    expect(check({ limit: "" }, false, true).errors.limit).toBe("Set a monthly limit first.");
  });
});

describe("unsaved changes and the save plan", () => {
  it("counts what differs, reading typed values by their meaning", async () => {
    const { saved } = await monday();
    expect(listChanges(typed(saved, { limit: "10000", warn: "80" }), saved, names)).toEqual([]);
    const changes = listChanges(typed(saved, { limit: "$14,000", warn: "120%" }), saved, names);
    expect(changes.map(({ label, value }) => [label, value])).toEqual([
      ["Monthly limit", "$14,000"],
      ["Warn me", "120%"],
    ]);
    expect(unsavedMessage(changes.length, 1)).toBe(
      "2 unsaved changes. One needs fixing before you can save.",
    );
    expect(unsavedMessage(1, 0)).toBe("1 unsaved change.");
  });

  it("sends only what changed, to the function that owns it", async () => {
    const { saved } = await monday();
    const draft: GuardrailsDraft = {
      ...saved,
      limit: "$14,000",
      hardStop: true,
      paused: true,
      idleRule: { ...saved.idleRule, idleForHours: 4 },
      autonomy: saved.autonomy.map((entry) =>
        entry.actionType === "snapshot-and-stop" ? { ...entry, level: "automatic" } : entry,
      ),
      protectedIds: ["clu_01", "clu_03"],
    };
    expect(planSave(draft, saved)).toEqual({
      budget: { limit: 14_000, hardStopEnabled: true },
      settings: { paused: true, idleRule: { idleForHours: 4 } },
      autonomy: [{ actionType: "snapshot-and-stop", level: "automatic" }],
      protection: [
        { id: "clu_04", protect: false },
        { id: "clu_03", protect: true },
      ],
    });
    const changes = listChanges(draft, saved, names);
    expect(changes.map((change) => change.sentence)).toEqual([
      "The monthly limit is now $14,000.",
      "Hard stop is on.",
      "“Stop idle GPUs” is now Automatic.",
      "“Idle for at least” is now 4 hours.",
      "Guardian is paused.",
      "clu_04 is no longer protected.",
      "finetune-llama-70b is protected.",
    ]);
    expect(savedDetail(changes.slice(0, 1))).toBe("The monthly limit is now $14,000.");
    expect(savedDetail(changes.slice(0, 2))).toBe(
      "The monthly limit is now $14,000, and 1 more change.",
    );
  });

  it("creates a budget with its thresholds when none was set (C1)", async () => {
    const { saved } = await monday("no-budget");
    expect(planSave(typed(saved, { limit: "$12,000" }), saved).budget).toEqual({
      limit: 12_000,
      warnAtPercent: 80,
      proposePauseAtPercent: 95,
    });
  });

  it("saves through the data layer, which then agrees with the draft", async () => {
    const { test, saved } = await monday();
    const draft = typed(saved, { limit: "$14,000" });
    const plan = planSave(draft, saved);
    if (plan.budget) await test.api.updateBudget(SCOPE, plan.budget);
    const after = draftFromSaved(
      await test.api.getBudget(SCOPE),
      await test.api.getGuardianSettings(),
    );
    expect(listChanges(draft, after, names)).toEqual([]);
  });
});

describe("the Budget card (04.1, 04.3)", () => {
  it("shows Monday's figures and forecast", async () => {
    const { budget, test } = await monday();
    const view = budgetCardView(budget, "llm-research", test.clock.now());
    expect(view.meta).toBe("Project llm-research · resets Dec 1");
    expect(view.metrics.map((metric) => metric.value)).toEqual(["$8,240.00", "$10,000.00", "82%"]);
    expect(view.track).toMatchObject({
      endLabel: "$10,000 · Hard stop off",
      warn: { percent: 80, label: "Warn 80%" },
      pause: { percent: 95, label: "Pause 95%" },
    });
    expect(view.forecast.message).toBe(
      "Runs out around Wednesday 16:30 at the current $31.20 an hour.",
    );
  });

  it("says the month lasts after the limit is raised to $14,000 (04.3)", async () => {
    const { test } = await monday();
    const budget = await test.api.updateBudget(SCOPE, { limit: 14_000 });
    const view = budgetCardView(budget, "llm-research", test.clock.now());
    expect(view.metrics.map((metric) => metric.value)).toEqual(["$8,240.00", "$14,000.00", "59%"]);
    expect(view.forecast.message).toBe(
      "Lasts the month. November ends around $13,230 at the current rate.",
    );
  });

  it("asks for a budget when none is set (C1)", async () => {
    const { budget, test } = await monday("no-budget");
    const view = budgetCardView(budget, "llm-research", test.clock.now());
    expect(view.track).toBeNull();
    expect(view.metrics[1]).toEqual({ label: "Limit", value: "Not set" });
    expect(view.forecast.message).toBe("Set a budget to get a forecast.");
  });
});

describe("autonomy choices (04.1)", () => {
  it("lets deleting storage be Suggest only", () => {
    expect(levelOptions("delete-storage").map((option) => option.disabled)).toEqual([
      false,
      true,
      true,
    ]);
    expect(levelOptions("snapshot-and-stop").some((option) => option.disabled)).toBe(false);
  });
});

describe("protected resources (04.1, 06.1)", () => {
  it("lists what is protected, what it is and who protected it", async () => {
    const { instances, saved } = await monday();
    expect(
      protectedRows(instances, [...saved.protectedIds, "inst_e5a1"], saved.protectedIds),
    ).toEqual([
      {
        id: "clu_01",
        name: "prod-inference",
        description: "4 × L40S · serving endpoint · protected by Sam",
      },
      {
        id: "clu_04",
        name: "staging-inference",
        description: "2 × A100 · serving endpoint · protected by Maya",
      },
      { id: "inst_e5a1", name: "eval-runner", description: "1 × A100 · protected when you save" },
    ]);
  });

  it("offers the running resources, the protected one checked and last, as 06.1", async () => {
    const { instances, insights, saved, test } = await monday();
    const options = protectOptions(
      instances,
      insights,
      new Map(),
      saved.protectedIds,
      test.clock.now(),
    );
    expect(
      options.map(({ name, description, protected: done }) => [name, description, done]),
    ).toEqual([
      ["eval-runner", "1 × A100 · steady", false],
      ["finetune-llama-70b", "4 × H200 · training", false],
      ["training-cluster-2", "3 × H100 · idle 24 h", false],
      ["prod-inference", "Already protected", true],
    ]);
    expect(searchOptions(options, "TRAIN").map((option) => option.name)).toEqual([
      "training-cluster-2",
    ]);
  });
});
