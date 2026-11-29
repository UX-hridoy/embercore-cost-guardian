import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderWithData } from "../shared/test-utils";
import { ReviewPanel } from "./review-panel";

/**
 * The review panel in the browser's shoes: opened from the address,
 * approving a stop, its steps, Undo, Escape, and the More menu's dialogs
 * (Figma 02.1 to 02.17, board 06.1).
 */
const navigation = vi.hoisted(() => ({
  search: "",
  push: vi.fn(),
  replace: vi.fn(),
}));

const toasts = vi.hoisted(() => ({ show: vi.fn() }));
vi.mock("@/components/guardian/toast/toast", () => ({ showToast: toasts.show }));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(navigation.search),
  usePathname: () => "/cost-guardian",
  useRouter: () => ({ replace: navigation.replace, push: navigation.push }),
}));

const SECOND = 1000;

beforeEach(() => {
  navigation.search = "scenario=monday-morning&finding=ins_19c";
  navigation.push.mockClear();
  navigation.replace.mockClear();
  toasts.show.mockClear();
});

async function openPanel(scenario = "monday-morning") {
  const rendered = renderWithData(<ReviewPanel />, scenario);
  const panel = await screen.findByRole("dialog", { name: /look idle|unused|busy/ });
  return { ...rendered, panel };
}

describe("Review panel, opening and closing", () => {
  it("opens from ?finding= with focus on the close button (02.1)", async () => {
    const { panel } = await openPanel();
    expect(panel).toHaveAccessibleName("3 H100s look idle");
    expect(within(panel).getByRole("button", { name: "Close" })).toHaveFocus();
    for (const name of [
      "Why Guardian thinks it is idle",
      "What will change",
      "How Guardian will do it",
    ]) {
      expect(within(panel).getByRole("heading", { level: 3, name })).toBeInTheDocument();
    }
    expect(within(panel).getByRole("table", { name: "Signals checked" })).toBeInTheDocument();
    expect(within(panel).getByText("up to $214.88/day")).toBeInTheDocument();
  });

  it("removes ?finding= on Escape and keeps the rest of the address", async () => {
    const user = userEvent.setup();
    await openPanel();
    await user.keyboard("{Escape}");
    expect(navigation.replace).toHaveBeenCalledWith("/cost-guardian?scenario=monday-morning", {
      scroll: false,
    });
  });

  it("says so for an unknown finding instead of crashing", async () => {
    navigation.search = "finding=ins_nope";
    renderWithData(<ReviewPanel />);
    expect(
      await screen.findByRole("heading", { name: "This finding no longer exists" }),
    ).toBeInTheDocument();
  });
});

describe("Review panel, approve, steps, done, undo", () => {
  it("approves, shows the steps advancing, then done with Undo (02.2, 02.3)", async () => {
    const user = userEvent.setup();
    const { panel, test } = await openPanel();
    // Hold the approval, so the button can be seen busy before the footer changes.
    const send = test.api.approveAction.bind(test.api);
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    const approve = vi.spyOn(test.api, "approveAction").mockImplementation(async (...args) => {
      await gate;
      return send(...args);
    });
    const stop = within(panel).getByRole("button", { name: "Snapshot & stop" });
    await user.click(stop);
    expect(approve).toHaveBeenCalledWith("act_55", undefined);
    // While busy, the pressed button keeps focus: off and busy, but not natively disabled.
    await waitFor(() => expect(stop).toHaveAttribute("aria-busy", "true"));
    expect(stop).toHaveAttribute("aria-disabled", "true");
    expect(stop).toHaveFocus();
    release();

    expect(
      await within(panel).findByRole("heading", { name: "Stopping 3 idle H100s" }),
    ).toBeInTheDocument();
    expect(within(panel).getByRole("heading", { level: 3, name: "Progress" })).toBeInTheDocument();
    // The footer changed: focus moves to its first working button, never the busy "working" one.
    await waitFor(() =>
      expect(within(panel).getByRole("button", { name: "Close panel" })).toHaveFocus(),
    );

    act(() => test.clock.advance(170 * SECOND));
    expect(
      await within(panel).findByRole("heading", { name: "3 H100s stopped" }, { timeout: 3000 }),
    ).toBeInTheDocument();
    const undo = within(panel).getByRole("button", { name: /^Undo · \d:\d\d$/ });

    const undoCall = vi.spyOn(test.api, "undoAction");
    await user.click(undo);
    expect(undoCall).toHaveBeenCalledWith("act_55");
    expect(
      await within(panel).findByRole("heading", { name: "Restarting 3 H100s" }),
    ).toBeInTheDocument();

    act(() => test.clock.advance(101 * SECOND));
    expect(
      await within(panel).findByRole(
        "heading",
        { name: "training-cluster-2 is running again" },
        { timeout: 3000 },
      ),
    ).toBeInTheDocument();
    expect(within(panel).getByText(/Programs were not restored/)).toBeInTheDocument();
  });

  it("leaves the undo to the toast when the panel is closed on a finished stop (02.4)", async () => {
    const user = userEvent.setup();
    const { panel, test, rerender } = await openPanel();
    await user.click(within(panel).getByRole("button", { name: "Snapshot & stop" }));
    act(() => test.clock.advance(170 * SECOND));
    await within(panel).findByRole("heading", { name: "3 H100s stopped" }, { timeout: 3000 });
    expect(toasts.show).not.toHaveBeenCalled();

    navigation.search = "scenario=monday-morning";
    rerender(<ReviewPanel />);
    await waitFor(() => expect(toasts.show).toHaveBeenCalledTimes(1));
    const toast = toasts.show.mock.calls[0]?.[0];
    expect(toast).toMatchObject({
      title: "3 H100s stopped",
      detail: "Snapshot saved. Saving up to $214.88 a day.",
    });
    expect(toast.undo.window.expiresAt.getTime() - toast.undo.window.startedAt.getTime()).toBe(
      10 * 60 * SECOND,
    );
  });

  it("shows a refused approval in plain words, not a crash", async () => {
    const user = userEvent.setup();
    const { panel, test } = await openPanel();
    // Someone else dismissed it a moment ago; this panel has not heard yet.
    await test.api.dismissInsight("ins_19c", "not-now");
    await user.click(within(panel).getByRole("button", { name: "Snapshot & stop" }));
    expect(await within(panel).findByRole("alert")).toHaveTextContent(
      /This (finding is no longer open|proposal was withdrawn)\./,
    );
  });

  it("disables the stop on stale data and points at the reason (A12)", async () => {
    navigation.search = "finding=ins_19c";
    const { panel } = await openPanel("stale-data");
    const approve = within(panel).getByRole("button", { name: "Snapshot & stop" });
    expect(approve).toBeDisabled();
    expect(approve).toHaveAccessibleDescription(/Data is 12 minutes old/);
  });
});

describe("Review panel, More menu", () => {
  it("stops without a snapshot after a second confirmation, focus on Cancel (02.17)", async () => {
    const user = userEvent.setup();
    const { panel, test } = await openPanel();
    const approve = vi.spyOn(test.api, "approveAction");
    await user.click(within(panel).getByRole("button", { name: "More" }));
    await user.click(await screen.findByRole("menuitem", { name: "Stop without snapshot…" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Stop without a safety copy?" });
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toHaveFocus();
    expect(within(dialog).getByText("The 80 GB disk stays attached")).toBeInTheDocument();
    expect(within(dialog).getByText("up to $215.28/day")).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Stop without snapshot" }));
    expect(approve).toHaveBeenCalledWith("act_55", { withoutSnapshot: true });
    expect(
      await within(panel).findByRole("heading", { name: "Stopping 3 idle H100s" }),
    ).toBeInTheDocument();
  });

  it("gives focus back to More when the confirmation is cancelled", async () => {
    const user = userEvent.setup();
    const { panel, test } = await openPanel();
    const approve = vi.spyOn(test.api, "approveAction");
    const more = within(panel).getByRole("button", { name: "More" });
    await user.click(more);
    await user.click(await screen.findByRole("menuitem", { name: "Stop without snapshot…" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(more).toHaveFocus());
    expect(approve).not.toHaveBeenCalled();
  });

  it("dismisses as actually busy, then closes the panel (06.1)", async () => {
    const user = userEvent.setup();
    const { panel, test } = await openPanel();
    const dismiss = vi.spyOn(test.api, "dismissInsight");
    await user.click(within(panel).getByRole("button", { name: "More" }));
    await user.click(await screen.findByRole("menuitem", { name: "Dismiss…" }));
    const dialog = await screen.findByRole("dialog", { name: "Why dismiss this finding?" });
    expect(within(dialog).getByRole("radio", { name: "It is actually busy" })).toBeChecked();
    expect(within(dialog).getByText("Mutes idle findings here for 7 days.")).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Dismiss" }));
    expect(dismiss).toHaveBeenCalledWith("ins_19c", "actually-busy");
    await waitFor(() => expect(navigation.replace).toHaveBeenCalled());
  });
});

describe("Review panel, variants", () => {
  it("low confidence offers no stop (02.10)", async () => {
    navigation.search = "finding=ins_31e";
    const { panel } = await openPanel("busy-gpu");
    expect(
      within(panel).queryByRole("button", { name: "Snapshot & stop" }),
    ).not.toBeInTheDocument();
    expect(within(panel).getByText("No action proposed")).toBeInTheDocument();
    expect(within(panel).getByRole("button", { name: "Mark as protected" })).toBeInTheDocument();
  });

  it("unused reserved capacity offers no stop (02.13)", async () => {
    navigation.search = "finding=ins_51r";
    const { panel } = await openPanel("reserved-and-spot");
    expect(
      within(panel).getByRole("heading", { level: 3, name: "What you can do" }),
    ).toBeInTheDocument();
    expect(
      within(panel).queryByRole("button", { name: "Snapshot & stop" }),
    ).not.toBeInTheDocument();
  });
});
