import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState, type ComponentProps } from "react";

import { ConfirmDialog } from "./confirm-dialog";

const stopWithoutSnapshot = {
  title: "Stop without a safety copy?",
  description: "The cluster stops now and no snapshot is taken.",
  rows: [
    { icon: "keep", label: "Kept", value: "The 80 GB disk stays attached" },
    {
      icon: "lose",
      label: "Missing",
      value: "A snapshot. If the disk is damaged later, there is no way back",
    },
    { icon: "save", label: "Saves", value: "If it stays idle", amount: "up to $215.28/day" },
  ],
  confirmLabel: "Stop without snapshot",
} as const;

type HarnessProps = Partial<ComponentProps<typeof ConfirmDialog>>;

/** Controls the dialog the way a screen does: a button opens it, `onOpenChange` closes it. */
function Harness({ onOpenChange, onConfirm = () => undefined, ...props }: HarnessProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        More
      </button>
      <ConfirmDialog
        {...stopWithoutSnapshot}
        {...props}
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          onOpenChange?.(next);
        }}
        onConfirm={onConfirm}
      />
    </>
  );
}

async function openDialog(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "More" }));
  return screen.findByRole("alertdialog");
}

describe("ConfirmDialog", () => {
  it("renders nothing while closed", () => {
    render(<Harness />);

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("is an alert dialog named by its title and described by its description", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const dialog = await openDialog(user);
    expect(dialog).toHaveAccessibleName("Stop without a safety copy?");
    expect(dialog).toHaveAccessibleDescription("The cluster stops now and no snapshot is taken.");
    expect(within(dialog).getByRole("heading", { name: stopWithoutSnapshot.title })).toBeVisible();
  });

  it("lists what will change as labelled facts, in order", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const dialog = await openDialog(user);
    expect(
      within(dialog)
        .getAllByRole("term")
        .map((term) => term.textContent),
    ).toEqual(["Kept", "Missing", "Saves"]);
    expect(within(dialog).getByText("The 80 GB disk stays attached")).toBeVisible();
    expect(within(dialog).getByText("up to $215.28/day")).toHaveClass("text-mono-sm");

    const rows = dialog.querySelectorAll("[data-slot=key-value-row]");
    expect(rows).toHaveLength(3);
    expect(rows[1]).toHaveAttribute("data-layout", "icon");
    expect(rows[1]).toHaveAttribute("data-icon", "lose");
  });

  it("leaves the list out when there are no rows", async () => {
    const user = userEvent.setup();
    render(<Harness rows={[]} />);

    const dialog = await openDialog(user);
    expect(dialog.querySelector("[data-slot=key-value-list]")).not.toBeInTheDocument();
  });

  it("shows a red warning badge that is hidden from screen readers", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const dialog = await openDialog(user);
    const badge = dialog.querySelector("[data-slot=confirm-dialog-icon]");
    expect(badge).toHaveClass(
      "bg-status-danger-subtle",
      "border-status-danger-border",
      "text-status-danger",
      "rounded-full",
    );
    expect(badge).toHaveAttribute("aria-hidden", "true");
  });

  it("names the action on a destructive button, beside an outline Cancel", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const dialog = await openDialog(user);
    expect(within(dialog).getByRole("button", { name: "Stop without snapshot" })).toHaveAttribute(
      "data-variant",
      "destructive",
    );
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toHaveAttribute(
      "data-variant",
      "outline",
    );
  });

  it("uses another word for the safe button when given one", async () => {
    const user = userEvent.setup();
    render(<Harness cancelLabel="Keep it off" />);

    const dialog = await openDialog(user);
    expect(within(dialog).getByRole("button", { name: "Keep it off" })).toHaveFocus();
  });

  it("puts focus on Cancel when it opens, never on the red button", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const dialog = await openDialog(user);
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toHaveFocus();
  });

  it("does not confirm when Enter is pressed right after it opens", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();
    render(<Harness onConfirm={onConfirm} onOpenChange={onOpenChange} />);

    await openDialog(user);
    await user.keyboard("{Enter}");

    expect(onConfirm).not.toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("keeps Tab inside the dialog, moving between the two buttons", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const dialog = await openDialog(user);
    const cancel = within(dialog).getByRole("button", { name: "Cancel" });
    const confirm = within(dialog).getByRole("button", { name: "Stop without snapshot" });

    await user.tab();
    expect(confirm).toHaveFocus();
    await user.tab();
    expect(cancel).toHaveFocus();
    await user.tab({ shift: true });
    expect(confirm).toHaveFocus();
  });

  it("calls onConfirm once when the red button is pressed, and stays open for the screen to close", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();
    render(<Harness onConfirm={onConfirm} onOpenChange={onOpenChange} />);

    const dialog = await openDialog(user);
    await user.click(within(dialog).getByRole("button", { name: "Stop without snapshot" }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
    expect(dialog).toBeInTheDocument();
  });

  it("cancels with the Cancel button and returns focus to what opened it", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(<Harness onConfirm={onConfirm} />);

    const dialog = await openDialog(user);
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();
    /* The library hands focus back a moment after the dialog has gone. */
    await waitFor(() => expect(screen.getByRole("button", { name: "More" })).toHaveFocus());
  });

  it("cancels on Escape", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();
    render(<Harness onConfirm={onConfirm} onOpenChange={onOpenChange} />);

    await openDialog(user);
    await user.keyboard("{Escape}");

    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("cancels on a click on the dimmed page", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Harness onOpenChange={onOpenChange} />);

    await openDialog(user);
    const overlay = document.querySelector("[data-slot=dialog-overlay]");
    if (!overlay) throw new Error("The dialog has no dimmed layer");
    await user.click(overlay);

    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  describe("while loading", () => {
    function LoadingHarness({ onOpenChange }: { onOpenChange: (open: boolean) => void }) {
      return (
        <ConfirmDialog
          {...stopWithoutSnapshot}
          open
          loading
          loadingLabel="Stopping"
          onOpenChange={onOpenChange}
          onConfirm={() => undefined}
        />
      );
    }

    it("shows the busy red button with its loading label and switches Cancel off", () => {
      render(<LoadingHarness onOpenChange={() => undefined} />);

      const confirm = screen.getByRole("button", { name: "Stopping" });
      expect(confirm).toHaveAttribute("aria-disabled", "true");
      expect(confirm).toHaveAttribute("aria-busy", "true");
      expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    });

    it("keeps the confirm label when no loading label is given", () => {
      render(
        <ConfirmDialog
          {...stopWithoutSnapshot}
          open
          loading
          onOpenChange={() => undefined}
          onConfirm={() => undefined}
        />,
      );

      expect(screen.getByRole("button", { name: "Stop without snapshot" })).toHaveAttribute(
        "aria-busy",
        "true",
      );
    });

    it("does not close on Escape", async () => {
      const user = userEvent.setup();
      const onOpenChange = vi.fn();
      render(<LoadingHarness onOpenChange={onOpenChange} />);

      await user.keyboard("{Escape}");

      expect(onOpenChange).not.toHaveBeenCalled();
      expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    });

    it("does not close on a click on the dimmed page", async () => {
      const user = userEvent.setup();
      const onOpenChange = vi.fn();
      render(<LoadingHarness onOpenChange={onOpenChange} />);

      const overlay = document.querySelector("[data-slot=dialog-overlay]");
      if (!overlay) throw new Error("The dialog has no dimmed layer");
      await user.click(overlay);

      expect(onOpenChange).not.toHaveBeenCalled();
      expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    });
  });
});
