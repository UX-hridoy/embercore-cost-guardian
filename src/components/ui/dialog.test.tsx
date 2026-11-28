import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState, type ComponentProps } from "react";

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./dialog";

function Example(props: ComponentProps<typeof Dialog>) {
  return (
    <Dialog {...props}>
      <DialogTrigger>Dismiss…</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Why dismiss this finding?</DialogTitle>
          <DialogDescription>Your answer applies to training-cluster-2 only.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose>Cancel</DialogClose>
          <button type="button">Dismiss</button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

describe("Dialog", () => {
  it("shows only its trigger until it is opened", () => {
    render(<Example />);

    const trigger = screen.getByRole("button", { name: "Dismiss…" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveAttribute("data-slot", "dialog-trigger");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens from the trigger as a dialog named by its title and described by its description", async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.click(screen.getByRole("button", { name: "Dismiss…" }));

    const dialog = await screen.findByRole("dialog", { name: "Why dismiss this finding?" });
    expect(dialog).toHaveAccessibleDescription("Your answer applies to training-cluster-2 only.");
    expect(dialog).toHaveAttribute("data-slot", "dialog-content");
    expect(screen.getByRole("heading", { name: "Why dismiss this finding?" })).toHaveAttribute(
      "data-slot",
      "dialog-title",
    );
  });

  it("opens with the keyboard and moves focus into the dialog", async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.tab();
    expect(screen.getByRole("button", { name: "Dismiss…" })).toHaveFocus();
    await user.keyboard("{Enter}");

    await screen.findByRole("dialog");
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
  });

  it("keeps Tab inside the dialog, in both directions", async () => {
    const user = userEvent.setup();
    render(<Example defaultOpen />);

    const cancel = screen.getByRole("button", { name: "Cancel" });
    const dismiss = screen.getByRole("button", { name: "Dismiss" });
    expect(cancel).toHaveFocus();

    await user.tab();
    expect(dismiss).toHaveFocus();
    await user.tab();
    expect(cancel).toHaveFocus();
    await user.tab({ shift: true });
    expect(dismiss).toHaveFocus();
  });

  it("takes the trigger out of the Tab order while open and hides it from screen readers", async () => {
    const user = userEvent.setup();
    render(<Example />);

    const trigger = screen.getByRole("button", { name: "Dismiss…" });
    expect(trigger).not.toHaveAttribute("tabindex");

    await user.click(trigger);
    await screen.findByRole("dialog");

    expect(trigger).toHaveAttribute("tabindex", "-1");
    expect(screen.queryByRole("button", { name: "Dismiss…" })).not.toBeInTheDocument();
  });

  it("closes on Escape and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Example onOpenChange={onOpenChange} />);

    await user.tab();
    await user.keyboard("{Enter}");
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    const trigger = screen.getByRole("button", { name: "Dismiss…" });
    expect(trigger).toHaveFocus();
    expect(trigger).not.toHaveAttribute("tabindex");
  });

  it("closes from a DialogClose button", async () => {
    const user = userEvent.setup();
    render(<Example defaultOpen />);

    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closes on a click on the dimmed page", async () => {
    const user = userEvent.setup();
    render(<Example defaultOpen />);

    const overlay = document.querySelector('[data-slot="dialog-overlay"]');
    expect(overlay).toBeInTheDocument();
    await user.click(overlay as Element);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("can be controlled from outside, without a trigger", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <Dialog open={false} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogTitle>Protect a resource</DialogTitle>
          <DialogDescription>Guardian still reports on these, but never acts.</DialogDescription>
          <DialogClose>Cancel</DialogClose>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    rerender(
      <Dialog open onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogTitle>Protect a resource</DialogTitle>
          <DialogDescription>Guardian still reports on these, but never acts.</DialogDescription>
          <DialogClose>Cancel</DialogClose>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByRole("dialog", { name: "Protect a resource" })).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
    // Still open: the owner of `open` decides.
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("returns focus to an outside button that opened it, when there is no trigger", async () => {
    const user = userEvent.setup();

    function OpenedFromOutside() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Review
          </button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent>
              <DialogTitle>3 H100s look idle</DialogTitle>
              <DialogClose>Cancel</DialogClose>
            </DialogContent>
          </Dialog>
        </>
      );
    }

    render(<OpenedFromOutside />);
    const opener = screen.getByRole("button", { name: "Review" });

    await user.click(opener);
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    await user.keyboard("{Escape}");

    await waitFor(() => expect(opener).toHaveFocus());
  });

  it("keeps a visually hidden title as the dialog's name", () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle className="sr-only">Change the monthly limit</DialogTitle>
          <DialogDescription>Applies from today.</DialogDescription>
        </DialogContent>
      </Dialog>,
    );

    expect(screen.getByRole("dialog", { name: "Change the monthly limit" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Change the monthly limit" })).toHaveClass(
      "sr-only",
    );
  });
});
