import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderWithData } from "../shared/test-utils";
import { GuardrailsContent } from "./guardrails-content";

/**
 * The Guardrails page in the browser's shoes (Figma 04.1 to 04.3, board
 * 06.1): editing the draft, the red messages and the banner, Discard,
 * Save and its toast, hard stop's confirmation and "Protect a resource".
 */
const navigation = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(""),
  usePathname: () => "/guardrails",
  useRouter: () => ({ replace: vi.fn(), push: navigation.push }),
}));

const toasts = vi.hoisted(() => ({ show: vi.fn() }));
vi.mock("@/components/guardian/toast/toast", () => ({ showToast: toasts.show }));

const SCOPE = "project:llm-research";

beforeEach(() => {
  navigation.push.mockClear();
  toasts.show.mockClear();
});

async function openPage(scenario = "monday-morning") {
  const user = userEvent.setup();
  const rendered = renderWithData(<GuardrailsContent />, scenario);
  await screen.findByRole("heading", { name: "Budget", level: 3 });
  return { user, ...rendered };
}

async function retype(user: ReturnType<typeof userEvent.setup>, name: string, text: string) {
  const field = screen.getByRole("textbox", { name });
  await user.clear(field);
  await user.type(field, text);
  return field;
}

describe("Guardrails (04.1)", () => {
  it("shows the saved budget, rules, autonomy, idle rule and protected resources", async () => {
    await openPage();
    for (const name of [
      "Budget",
      "What Guardian may do",
      "When something counts as idle",
      "Protected resources",
    ]) {
      expect(screen.getByRole("heading", { name, level: 3 })).toBeInTheDocument();
    }
    expect(screen.getByRole("textbox", { name: "Monthly limit" })).toHaveValue("$10,000");
    expect(screen.getByRole("meter", { name: "Budget used" })).toBeInTheDocument();
    expect(
      screen.getByText("Runs out around Wednesday 16:30 at the current $31.20 an hour."),
    ).toBeInTheDocument();
    expect(screen.getByText("4 × L40S · serving endpoint · protected by Sam")).toBeInTheDocument();
    // Nothing to save or discard yet (04.3's rule).
    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Discard" })).toBeDisabled();
  });

  it("lets deleting storage be Suggest only", async () => {
    await openPage();
    const row = screen.getByRole("radiogroup", { name: "Delete idle storage" });
    expect(within(row).getByRole("radio", { name: "Ask first" })).toBeDisabled();
    expect(within(row).getByRole("radio", { name: "Automatic" })).toBeDisabled();
    expect(within(row).getByRole("radio", { name: "Suggest" })).toBeChecked();
  });
});

describe("editing (04.2)", () => {
  it("shows the red message under an invalid field, counts the changes and blocks Save", async () => {
    const { user } = await openPage();
    await retype(user, "Monthly limit", "$14,000");
    const warn = await retype(user, "Warn me", "120%");
    expect(warn).toHaveAttribute("aria-invalid", "true");
    expect(warn).toHaveAccessibleDescription("Guardian sends an alert. Must be below 95%.");
    expect(
      screen.getByText("2 unsaved changes. One needs fixing before you can save."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Show me" }));
    expect(warn).toHaveFocus();
  });

  it("restores the saved values with Discard", async () => {
    const { user } = await openPage();
    await retype(user, "Monthly limit", "$14,000");
    await user.click(screen.getByRole("button", { name: "Discard" }));
    expect(screen.getByRole("textbox", { name: "Monthly limit" })).toHaveValue("$10,000");
    expect(screen.queryByText(/unsaved change/)).not.toBeInTheDocument();
  });
});

describe("saving (04.3)", () => {
  it("saves through the API, shows the toast and the new figures, and has nothing left to save", async () => {
    const { user, test } = await openPage();
    await retype(user, "Monthly limit", "$14,000");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(toasts.show).toHaveBeenCalled());
    expect(toasts.show.mock.calls[0]?.[0]).toMatchObject({
      title: "Guardrails saved",
      detail: "The monthly limit is now $14,000.",
      undo: { onUndo: expect.any(Function) },
    });
    expect((await test.api.getBudget(SCOPE)).limit).toBe(14_000);
    expect(await screen.findByText("$14,000.00")).toBeInTheDocument();
    expect(screen.getByText("59%")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Discard" })).toBeDisabled();
    // The raised limit closes Monday's budget finding (C11): the dashboard follows without a reload.
    expect((await test.api.getInsight("ins_20a")).insight.resolvedReason).toBe("budget-raised");
  });

  it("puts the previous values back with the toast's Undo", async () => {
    const { user, test } = await openPage();
    await retype(user, "Monthly limit", "$14,000");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(toasts.show).toHaveBeenCalled());
    toasts.show.mock.calls[0]?.[0].undo.onUndo();
    await waitFor(async () => expect((await test.api.getBudget(SCOPE)).limit).toBe(10_000));
    await waitFor(() =>
      expect(toasts.show).toHaveBeenLastCalledWith(
        expect.objectContaining({ title: "Changes undone" }),
      ),
    );
  });

  it("saves autonomy, the idle rule and a pause together", async () => {
    const { user, test } = await openPage();
    const stop = screen.getByRole("radiogroup", { name: "Stop idle GPUs" });
    await user.click(within(stop).getByRole("radio", { name: "Automatic" }));
    await user.click(screen.getByRole("switch", { name: "Pause Guardian" }));
    expect(screen.getByText("2 unsaved changes.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(toasts.show).toHaveBeenCalled());
    const settings = await test.api.getGuardianSettings();
    expect(settings.paused).toBe(true);
    expect(settings.autonomy[0]?.level).toBe("automatic");
    expect((await test.api.getGuardianStatus()).state).toBe("paused");
  });
});

describe("keyboard focus around Save (Phase 6, accessibility A2)", () => {
  it("moves focus to the page heading when Save is pressed, not to the page", async () => {
    const { user } = await openPage();
    await retype(user, "Monthly limit", "$14,000");
    screen.getByRole("button", { name: "Save changes" }).focus();
    await user.keyboard("{Enter}");
    await waitFor(() => expect(toasts.show).toHaveBeenCalled());
    expect(screen.getByRole("heading", { name: "Guardrails", level: 2 })).toHaveFocus();
  });

  it("moves focus to the page heading when Discard is pressed", async () => {
    const { user } = await openPage();
    await retype(user, "Monthly limit", "$14,000");
    await user.click(screen.getByRole("button", { name: "Discard" }));
    expect(screen.getByRole("heading", { name: "Guardrails", level: 2 })).toHaveFocus();
  });
});

describe("hard stop (06.1)", () => {
  it("asks first, with focus on Cancel, and turns it on only when confirmed", async () => {
    const { user } = await openPage();
    const toggle = screen.getByRole("switch", { name: "Hard stop at 100%" });
    await user.click(toggle);
    const dialog = await screen.findByRole("alertdialog", { name: "Turn on hard stop?" });
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toHaveFocus();
    expect(within(dialog).getByText("Protected resources, such as prod-inference")).toBeVisible();
    await user.keyboard("{Escape}");
    expect(toggle).not.toBeChecked();
    await user.click(toggle);
    await user.click(await screen.findByRole("button", { name: "Turn on hard stop" }));
    expect(toggle).toBeChecked();
    expect(screen.getByText("1 unsaved change.")).toBeInTheDocument();
  });
});

describe("protected resources (04.1, 06.1)", () => {
  it("protects a chosen resource and removes another, saved with setProtected", async () => {
    const { user, test } = await openPage();
    await user.click(screen.getByRole("button", { name: "Protect a resource" }));
    const dialog = await screen.findByRole("dialog", { name: "Protect a resource" });
    expect(within(dialog).getByRole("checkbox", { name: "prod-inference" })).toBeDisabled();
    const protect = within(dialog).getByRole("button", { name: "Protect" });
    expect(protect).toBeDisabled();
    await user.type(within(dialog).getByRole("searchbox", { name: "Search clusters" }), "fine");
    await user.click(within(dialog).getByRole("checkbox", { name: "finetune-llama-70b" }));
    await user.click(within(dialog).getByRole("button", { name: "Protect 1 resource" }));
    expect(screen.getByText("4 × H200 · protected when you save")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Remove staging-inference" }));
    expect(screen.getByText("2 unsaved changes.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(toasts.show).toHaveBeenCalled());
    expect((await test.api.getGuardianSettings()).protectedResourceIds.toSorted()).toEqual([
      "clu_01",
      "clu_03",
    ]);
  });
});

describe("leaving with unsaved changes (04.2)", () => {
  it("asks with a Confirm Dialog before following a link, and goes only when told", async () => {
    const { user } = await openPage();
    await retype(user, "Monthly limit", "$14,000");
    const link = document.createElement("a");
    link.href = "/activity";
    link.textContent = "Activity";
    document.body.append(link);
    await user.click(link);
    const dialog = await screen.findByRole("alertdialog", { name: "Leave without saving?" });
    expect(within(dialog).getByText("1 unsaved change will be lost.")).toBeVisible();
    expect(within(dialog).getByRole("button", { name: "Keep editing" })).toHaveFocus();
    await user.click(within(dialog).getByRole("button", { name: "Discard changes" }));
    expect(navigation.push).toHaveBeenCalledWith("/activity");
    link.remove();
  });

  it("does not ask while Save is sending the changes (flows F1)", async () => {
    const { user, test } = await openPage();
    let finish = () => {};
    const real = test.api.updateBudget.bind(test.api);
    vi.spyOn(test.api, "updateBudget").mockImplementation(
      (...args) =>
        new Promise((resolve, reject) => {
          finish = () => void real(...args).then(resolve, reject);
        }),
    );
    await retype(user, "Monthly limit", "$14,000");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    const link = document.createElement("a");
    link.href = "/activity";
    link.textContent = "Activity";
    document.body.append(link);
    let followed = false;
    link.addEventListener("click", (event) => {
      followed = !event.defaultPrevented;
      event.preventDefault();
    });
    await user.click(link);
    expect(followed).toBe(true);
    expect(screen.queryByRole("alertdialog", { name: "Leave without saving?" })).toBeNull();
    finish();
    await waitFor(() => expect(toasts.show).toHaveBeenCalled());
    link.remove();
  });
});

describe("states", () => {
  it("shows the error with Try again when the data cannot be read", async () => {
    renderWithData(<GuardrailsContent />, "load-error");
    expect(
      await screen.findByRole("heading", { name: "Couldn’t load your guardrails" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("says who paused Guardian (paused)", async () => {
    await openPage("paused");
    expect(screen.getByRole("switch", { name: "Pause Guardian" })).toBeChecked();
    expect(
      screen.getByText("Paused by Sam at 07:14. No new findings until you resume."),
    ).toBeInTheDocument();
  });

  it("asks for a budget when none is set (no-budget)", async () => {
    await openPage("no-budget");
    expect(screen.getByText("Set a budget to get a forecast.")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Monthly limit" })).toHaveValue("");
  });
});
