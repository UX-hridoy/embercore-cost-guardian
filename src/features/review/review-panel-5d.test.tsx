import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderWithData } from "../shared/test-utils";
import { focusHomeHeading } from "./focus-home";
import { focusFirstWorking } from "./use-keep-focus";
import { ReviewPanel } from "./review-panel";

/**
 * Phase 5d in the browser's shoes: the failure states with Retry (02.14 to
 * 02.19), the budget review panel (03.1 to 03.4) with its pause rule, and
 * "Raise the budget" (board 06.1).
 */
const navigation = vi.hoisted(() => ({ search: "", push: vi.fn(), replace: vi.fn() }));
const toasts = vi.hoisted(() => ({ show: vi.fn() }));
vi.mock("@/components/guardian/toast/toast", () => ({ showToast: toasts.show }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(navigation.search),
  usePathname: () => "/cost-guardian",
  useRouter: () => ({ replace: navigation.replace, push: navigation.push }),
}));

const SECOND = 1000;

beforeEach(() => {
  navigation.push.mockClear();
  navigation.replace.mockClear();
  toasts.show.mockClear();
});

async function openIdle(scenario: string) {
  navigation.search = `scenario=${scenario}&finding=ins_19c`;
  const rendered = renderWithData(<ReviewPanel />, scenario);
  const panel = await screen.findByRole("dialog", { name: "3 H100s look idle" });
  return { ...rendered, panel };
}

async function openBudget(scenario = "monday-morning") {
  navigation.search = `scenario=${scenario}&finding=ins_20a`;
  const rendered = renderWithData(<ReviewPanel />, scenario);
  const panel = await screen.findByRole("dialog", { name: /Budget|Over budget/ });
  return { ...rendered, panel };
}

describe("Failure states (02.14 to 02.19)", () => {
  it("02.16: Retry snapshot keeps the panel, shows the new attempt, and it succeeds", async () => {
    const user = userEvent.setup();
    const { panel, test } = await openIdle("snapshot-failure");
    await user.click(within(panel).getByRole("button", { name: "Snapshot & stop" }));
    act(() => test.clock.advance(60 * SECOND));
    expect(
      await within(panel).findByRole(
        "heading",
        { name: "Snapshot failed, so nothing was stopped" },
        { timeout: 3000 },
      ),
    ).toBeInTheDocument();
    expect(within(panel).getByRole("alert")).toHaveTextContent(/SNAP-409/);
    expect(toasts.show).not.toHaveBeenCalled();

    // Hold the retry, so the button can be seen busy before the footer changes.
    const send = test.api.retryAction.bind(test.api);
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    const retry = vi.spyOn(test.api, "retryAction").mockImplementation(async (...args) => {
      await gate;
      return send(...args);
    });
    const retryButton = within(panel).getByRole("button", { name: "Retry snapshot" });
    await user.click(retryButton);
    expect(retry).toHaveBeenCalledWith("act_55", undefined);
    // While busy, the pressed button keeps focus.
    await waitFor(() => expect(retryButton).toHaveAttribute("aria-busy", "true"));
    expect(retryButton).toHaveAttribute("aria-disabled", "true");
    expect(retryButton).toHaveFocus();
    release();
    expect(
      await within(panel).findByRole("heading", { name: "Stopping 3 idle H100s" }),
    ).toBeInTheDocument();
    // The footer changed: focus moves to its first working button.
    await waitFor(() =>
      expect(within(panel).getByRole("button", { name: "Close panel" })).toHaveFocus(),
    );

    act(() => test.clock.advance(170 * SECOND));
    expect(
      await within(panel).findByRole("heading", { name: "3 H100s stopped" }, { timeout: 3000 }),
    ).toBeInTheDocument();
    expect((await test.api.getAction("act_55")).attempt).toBe(2);
  });

  it("02.16: Stop without snapshot confirms first, focus on Cancel, then retries without one", async () => {
    const user = userEvent.setup();
    const { panel, test } = await openIdle("snapshot-failure");
    await user.click(within(panel).getByRole("button", { name: "Snapshot & stop" }));
    act(() => test.clock.advance(60 * SECOND));
    await within(panel).findByRole("button", { name: "Retry snapshot" }, { timeout: 3000 });
    const retry = vi.spyOn(test.api, "retryAction");
    await user.click(within(panel).getByRole("button", { name: "Stop without snapshot" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Stop without a safety copy?" });
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toHaveFocus();
    await user.click(within(dialog).getByRole("button", { name: "Stop without snapshot" }));
    expect(retry).toHaveBeenCalledWith("act_55", { withoutSnapshot: true });
  });

  it("02.18: Retry stop re-runs from the re-check and skips the snapshot", async () => {
    const user = userEvent.setup();
    const { panel, test } = await openIdle("stop-failed");
    await user.click(within(panel).getByRole("button", { name: "Snapshot & stop" }));
    act(() => test.clock.advance(5 * 60 * SECOND));
    await within(panel).findByRole(
      "heading",
      { name: "Couldn’t stop. Still running" },
      { timeout: 3000 },
    );
    expect(
      within(panel).getByRole("heading", { level: 3, name: "Where things stand" }),
    ).toBeInTheDocument();
    await user.click(within(panel).getByRole("button", { name: "Retry stop" }));
    const action = await test.api.getAction("act_55");
    expect(action.steps.map((step) => step.status)).toEqual([
      "running",
      "pending",
      "pending",
      "pending",
    ]);
    act(() => test.clock.advance(5 * SECOND));
    // The snapshot step passes at once: it exists already.
    await waitFor(async () =>
      expect((await test.api.getAction("act_55")).steps[1]?.status).toBe("done"),
    );
  });

  it("02.19: Retry restart works while the undo window is open", async () => {
    const user = userEvent.setup();
    const { panel, test } = await openIdle("undo-failed");
    await user.click(within(panel).getByRole("button", { name: "Snapshot & stop" }));
    act(() => test.clock.advance(170 * SECOND));
    await user.click(
      await within(panel).findByRole("button", { name: /^Undo · / }, { timeout: 3000 }),
    );
    act(() => test.clock.advance(30 * SECOND));
    await within(panel).findByRole(
      "heading",
      { name: "Couldn’t restart. Your snapshot is safe" },
      { timeout: 3000 },
    );
    const undo = vi.spyOn(test.api, "undoAction");
    await user.click(within(panel).getByRole("button", { name: "Retry restart" }));
    expect(undo).toHaveBeenCalledWith("act_55");
    expect(
      await within(panel).findByRole("heading", { name: "Restarting 3 H100s" }),
    ).toBeInTheDocument();
  });
});

describe("Budget review panel (03.1 to 03.4)", () => {
  it("03.1: opens the budget finding in the same panel, focus on the close button", async () => {
    const { panel } = await openBudget();
    expect(panel).toHaveAccessibleName("Budget runs out Wednesday afternoon");
    expect(within(panel).getByRole("button", { name: "Close" })).toHaveFocus();
    expect(within(panel).getByRole("table", { name: "What is driving it" })).toBeInTheDocument();
    for (const name of ["The rule Guardian proposes", "How Guardian will do it"]) {
      expect(within(panel).getByRole("heading", { level: 3, name })).toBeInTheDocument();
    }
    expect(within(panel).getByRole("button", { name: "Approve pause rule" })).toBeEnabled();
  });

  it("03.3: approving waits for the trigger; Turn off rule proposes a fresh rule", async () => {
    const user = userEvent.setup();
    const { panel, test } = await openBudget();
    await user.click(within(panel).getByRole("button", { name: "Approve pause rule" }));
    expect(
      await within(panel).findByRole("heading", { name: "The pause rule is on" }),
    ).toBeInTheDocument();
    const cancel = vi.spyOn(test.api, "cancelAction");
    await user.click(within(panel).getByRole("button", { name: "Turn off rule" }));
    expect(cancel).toHaveBeenCalledWith("act_57");
    expect(
      await within(panel).findByRole("button", { name: "Approve pause rule" }),
    ).toBeInTheDocument();
    expect((await test.api.getInsight("ins_20a")).insight.proposedActionId).not.toBe("act_57");
  });

  it("03.4: past the trigger, approving pauses at once; the toast offers no undo", async () => {
    const user = userEvent.setup();
    const { panel, test } = await openBudget("budget-day");
    await user.click(within(panel).getByRole("button", { name: "Approve pause rule" }));
    expect(
      await within(panel).findByRole("heading", { name: "Pausing finetune-llama-70b" }),
    ).toBeInTheDocument();
    act(() => test.clock.advance(250 * SECOND));
    expect(
      await within(panel).findByRole(
        "heading",
        { name: "finetune-llama-70b was paused" },
        { timeout: 3000 },
      ),
    ).toBeInTheDocument();
    const resume = within(panel).getByRole("button", { name: "Resume job" });
    expect(resume).toBeDisabled();
    expect(resume).toHaveAccessibleDescription(/Raise the budget or stop something else first/);
    expect(within(panel).queryByRole("button", { name: /^Undo/ })).not.toBeInTheDocument();
  });
});

describe("Raise the budget (board 06.1)", () => {
  it("starts in the field with the suggestion, says why a limit is refused, and raises", async () => {
    const user = userEvent.setup();
    const { panel, test } = await openBudget();
    await user.click(within(panel).getByRole("button", { name: "Raise budget" }));
    const dialog = await screen.findByRole("dialog", { name: "Raise the budget" });
    const field = within(dialog).getByRole("textbox", { name: "New monthly limit" });
    await waitFor(() => expect(field).toHaveFocus());
    expect(field).toHaveValue("$14,000");
    expect(within(dialog).getByText("Moves from $9,500 to $13,300")).toBeInTheDocument();

    await user.clear(field);
    await user.type(field, "9000");
    await user.tab();
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field).toHaveAccessibleDescription("Enter more than the current $10,000.");

    const update = vi.spyOn(test.api, "updateBudget");
    await user.clear(field);
    await user.type(field, "14000{Enter}");
    expect(update).toHaveBeenCalledWith("project:llm-research", { limit: 14_000 });
    expect(
      await within(panel).findByRole("heading", { name: "Budget raised to $14,000" }),
    ).toBeInTheDocument();
  });
});

function Page({ withOpener }: { withOpener: boolean }) {
  return (
    <>
      <section data-focus-home="Idle Watchdog">
        <h2>Idle Watchdog</h2>
        {withOpener ? <button type="button">Review & fix</button> : <p>All clear</p>}
      </section>
      <section data-focus-home="Spend Guardrails">
        <h2>Spend Guardrails</h2>
      </section>
      <ReviewPanel />
    </>
  );
}

describe("Focus when the opener is gone (5c review, Part 1)", () => {
  it("closing the panel after the opener left focuses its section's heading", async () => {
    navigation.search = "scenario=monday-morning";
    const { rerender } = renderWithData(<Page withOpener />);
    screen.getByRole("button", { name: "Review & fix" }).focus();
    navigation.search = "scenario=monday-morning&finding=ins_19c";
    rerender(<Page withOpener />);
    await screen.findByRole("dialog", { name: "3 H100s look idle" });

    // The stop finished: the zone turned "All clear" and the opener is gone.
    rerender(<Page withOpener={false} />);
    navigation.search = "scenario=monday-morning";
    rerender(<Page withOpener={false} />);
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Idle Watchdog" })).toHaveFocus(),
    );
  });

  it.each([
    ["ins_19c", "3 H100s look idle", "Idle Watchdog"],
    ["ins_20a", "Budget runs out Wednesday afternoon", "Spend Guardrails"],
  ])(
    "a deep link to %s (no opener) closes onto its section's heading",
    async (finding, panelName, home) => {
      navigation.search = `scenario=monday-morning&finding=${finding}`;
      const { rerender } = renderWithData(<Page withOpener />);
      await screen.findByRole("dialog", { name: panelName });
      navigation.search = "scenario=monday-morning";
      rerender(<Page withOpener />);
      await waitFor(() => expect(screen.getByRole("heading", { name: home })).toHaveFocus());
    },
  );

  it("returns to the opener when it is still there", async () => {
    navigation.search = "scenario=monday-morning";
    const { rerender } = renderWithData(<Page withOpener />);
    const opener = screen.getByRole("button", { name: "Review & fix" });
    opener.focus();
    navigation.search = "scenario=monday-morning&finding=ins_19c";
    rerender(<Page withOpener />);
    await screen.findByRole("dialog", { name: "3 H100s look idle" });
    navigation.search = "scenario=monday-morning";
    rerender(<Page withOpener />);
    await waitFor(() => expect(opener).toHaveFocus());
  });

  it("goes to the heading of the section the opener was in", () => {
    render(
      <section data-focus-home="Idle Watchdog">
        <h2>Idle Watchdog</h2>
      </section>,
    );
    expect(focusHomeHeading("Idle Watchdog")).toBe(true);
    const heading = screen.getByRole("heading", { name: "Idle Watchdog" });
    expect(heading).toHaveFocus();
    expect(heading).toHaveAttribute("tabindex", "-1");
    expect(focusHomeHeading("findings")).toBe(false);
  });
});

/**
 * Bug from the 5d review: after Approve, a plain focus() on a footer button
 * scrolled the panel itself (a fixed box that hides its overflow), pushing
 * the header out of the top. Every focus the panel moves must not scroll,
 * and the panel must end up at the top.
 */
describe("The panel never scrolls when focus moves (5d review)", () => {
  /** Records every focus() call made inside the panel, and fakes a scrolled panel. */
  function watchPanel(panel: HTMLElement) {
    let scrollTop = 300;
    Object.defineProperty(panel, "scrollTop", {
      configurable: true,
      get: () => scrollTop,
      set: (value: number) => {
        scrollTop = value;
      },
    });
    const calls: (FocusOptions | undefined)[] = [];
    let armed = false;
    let ignored: HTMLElement | null = null;
    const original = HTMLElement.prototype.focus;
    const spy = vi.spyOn(HTMLElement.prototype, "focus").mockImplementation(function (
      this: HTMLElement,
      options?: FocusOptions,
    ) {
      // Only the panel's own moves count, not the test's click on the button.
      if (armed && this !== ignored && panel.contains(this)) calls.push(options);
      original.call(this, options);
    });
    restoreFocus = () => spy.mockRestore();
    return {
      calls,
      /** Starts recording; the button about to be clicked is the test's own focus. */
      arm: (clicked: HTMLElement) => {
        armed = true;
        ignored = clicked;
      },
      scrollTop: () => scrollTop,
      restore: () => spy.mockRestore(),
    };
  }

  let restoreFocus: (() => void) | null = null;
  afterEach(() => {
    restoreFocus?.();
    restoreFocus = null;
  });

  async function expectSettled(watch: ReturnType<typeof watchPanel>) {
    // The panel is put back at the top, and focus ends on a working footer button.
    await waitFor(() => expect(watch.scrollTop()).toBe(0));
    await waitFor(() =>
      expect(document.activeElement?.closest("[data-slot=sheet-footer]")).not.toBeNull(),
    );
    expect(watch.calls.every((options) => options?.preventScroll === true)).toBe(true);
    watch.restore();
  }

  it("focusFirstWorking focuses without scrolling and resets the panel", () => {
    render(
      <div data-slot="sheet-content">
        <div data-slot="sheet-footer">
          <button type="button" disabled>
            Working
          </button>
          <button type="button">Close panel</button>
        </div>
      </div>,
    );
    const sheet = document.querySelector<HTMLElement>("[data-slot=sheet-content]")!;
    const watch = watchPanel(sheet);
    watch.arm(document.body);
    focusFirstWorking(document.querySelector("[data-slot=sheet-footer]"));
    expect(screen.getByRole("button", { name: "Close panel" })).toHaveFocus();
    expect(watch.calls).toEqual([{ preventScroll: true }]);
    expect(watch.scrollTop()).toBe(0);
    watch.restore();
  });

  it("budget panel: Approve pause rule (03.1 to 03.3)", async () => {
    const user = userEvent.setup();
    const { panel } = await openBudget();
    const watch = watchPanel(panel);
    const approve = within(panel).getByRole("button", { name: "Approve pause rule" });
    watch.arm(approve);
    await user.click(approve);
    await within(panel).findByRole("heading", { name: "The pause rule is on" });
    await expectSettled(watch);
    expect(within(panel).getByRole("heading", { level: 2 })).toBeVisible();
  });

  it("idle panel: Approve, then Undo", async () => {
    const user = userEvent.setup();
    const { panel, test } = await openIdle("monday-morning");
    let watch = watchPanel(panel);
    const approve = within(panel).getByRole("button", { name: "Snapshot & stop" });
    watch.arm(approve);
    await user.click(approve);
    await expectSettled(watch);

    act(() => test.clock.advance(170 * SECOND));
    const undo = await within(panel).findByRole("button", { name: /^Undo · / }, { timeout: 3000 });
    watch = watchPanel(panel);
    watch.arm(undo);
    await user.click(undo);
    await expectSettled(watch);
  });

  it("idle panel: Retry after a failed snapshot", async () => {
    const user = userEvent.setup();
    const { panel, test } = await openIdle("snapshot-failure");
    await user.click(within(panel).getByRole("button", { name: "Snapshot & stop" }));
    act(() => test.clock.advance(60 * SECOND));
    const retry = await within(panel).findByRole(
      "button",
      { name: "Retry snapshot" },
      { timeout: 3000 },
    );
    const watch = watchPanel(panel);
    watch.arm(retry);
    await user.click(retry);
    await expectSettled(watch);
  });
});
