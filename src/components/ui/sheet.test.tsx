import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState, type ComponentProps } from "react";

import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "./sheet";

type ExampleProps = ComponentProps<typeof Sheet> & {
  content?: Omit<ComponentProps<typeof SheetContent>, "children">;
};

function Example({ content, ...props }: ExampleProps) {
  return (
    <Sheet {...props}>
      <SheetTrigger>Review & fix</SheetTrigger>
      <SheetContent {...content}>
        <SheetHeader>
          <SheetTitle>3 H100s look idle</SheetTitle>
          <SheetDescription>training-cluster-2 has done nothing since Sunday.</SheetDescription>
        </SheetHeader>
        <SheetBody>
          <p>GPU use has been 0% for 24 hours.</p>
        </SheetBody>
        <SheetFooter>
          <button type="button">Snapshot & stop</button>
          <SheetClose>Cancel</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

describe("Sheet", () => {
  it("shows only its trigger until it is opened", () => {
    render(<Example />);

    expect(screen.getByRole("button", { name: "Review & fix" })).toHaveAttribute(
      "data-slot",
      "sheet-trigger",
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens as a dialog named by its title and described by its description", async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.click(screen.getByRole("button", { name: "Review & fix" }));

    const panel = await screen.findByRole("dialog", { name: "3 H100s look idle" });
    expect(panel).toHaveAccessibleDescription("training-cluster-2 has done nothing since Sunday.");
    expect(panel).toHaveAttribute("data-slot", "sheet-content");
    expect(
      within(panel).getByText("GPU use has been 0% for 24 hours.").parentElement,
    ).toHaveAttribute("data-slot", "sheet-body");
  });

  it("has a close button named Close that closes the panel", async () => {
    const user = userEvent.setup();
    render(<Example defaultOpen />);

    const close = screen.getByRole("button", { name: "Close" });
    expect(close.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    await user.click(close);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("moves focus into the panel and keeps Tab inside it", async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.tab();
    await user.keyboard("{Enter}");
    await screen.findByRole("dialog");

    const confirm = screen.getByRole("button", { name: "Snapshot & stop" });
    const cancel = screen.getByRole("button", { name: "Cancel" });
    const close = screen.getByRole("button", { name: "Close" });
    expect(confirm).toHaveFocus();

    await user.tab();
    expect(cancel).toHaveFocus();
    await user.tab();
    expect(close).toHaveFocus();
    await user.tab();
    expect(confirm).toHaveFocus();
  });

  it("closes on Escape and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Example onOpenChange={onOpenChange} />);

    await user.tab();
    await user.keyboard("{Enter}");
    await screen.findByRole("dialog");
    expect(screen.getByText("Review & fix")).toHaveAttribute("tabindex", "-1");

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(screen.getByRole("button", { name: "Review & fix" })).toHaveFocus();
  });

  it("closes from a SheetClose button and from a click on the dimmed page", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Example defaultOpen />);

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    unmount();

    render(<Example defaultOpen />);
    const overlay = document.querySelector('[data-slot="sheet-overlay"]');
    expect(overlay).toBeInTheDocument();
    await user.click(overlay as Element);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("can be controlled from outside", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Example open onOpenChange={onOpenChange} />);

    await user.keyboard("{Escape}");

    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  describe("initialFocus", () => {
    async function openWithKeyboard(user: ReturnType<typeof userEvent.setup>) {
      await user.tab();
      await user.keyboard("{Enter}");
      await screen.findByRole("dialog");
    }

    it("starts on the close button when set to close, not on the primary action", async () => {
      const user = userEvent.setup();
      render(<Example content={{ initialFocus: "close" }} />);

      await openWithKeyboard(user);

      expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();
      await user.tab();
      expect(screen.getByRole("button", { name: "Snapshot & stop" })).toHaveFocus();
    });

    it("starts on the first control when set to first", async () => {
      const user = userEvent.setup();
      render(<Example content={{ initialFocus: "first" }} />);

      await openWithKeyboard(user);

      expect(screen.getByRole("button", { name: "Snapshot & stop" })).toHaveFocus();
    });

    it("still returns focus to the trigger on close", async () => {
      const user = userEvent.setup();
      render(<Example content={{ initialFocus: "close" }} />);

      await openWithKeyboard(user);
      await user.keyboard("{Escape}");

      expect(screen.getByRole("button", { name: "Review & fix" })).toHaveFocus();
    });

    it("returns focus to a button outside that opened it, with no trigger", async () => {
      const user = userEvent.setup();

      function Controlled() {
        const [open, setOpen] = useState(false);
        return (
          <>
            <button type="button" onClick={() => setOpen(true)}>
              Review finding
            </button>
            <Example open={open} onOpenChange={setOpen} content={{ initialFocus: "close" }} />
          </>
        );
      }
      render(<Controlled />);

      await user.click(screen.getByRole("button", { name: "Review finding" }));
      expect(await screen.findByRole("button", { name: "Close" })).toHaveFocus();

      await user.keyboard("{Escape}");
      expect(screen.getByRole("button", { name: "Review finding" })).toHaveFocus();
    });

    it("runs the caller's onOpenAutoFocus, which can take charge of focus", async () => {
      const user = userEvent.setup();
      const onOpenAutoFocus = vi.fn((event: Event) => {
        event.preventDefault();
        screen.getByRole("button", { name: "Cancel" }).focus();
      });
      render(<Example content={{ initialFocus: "close", onOpenAutoFocus }} />);

      await openWithKeyboard(user);

      expect(onOpenAutoFocus).toHaveBeenCalledTimes(1);
      expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
    });

    it("runs a caller's onOpenAutoFocus that leaves focus alone, then focuses the close button", async () => {
      const user = userEvent.setup();
      const onOpenAutoFocus = vi.fn();
      render(<Example content={{ initialFocus: "close", onOpenAutoFocus }} />);

      await openWithKeyboard(user);

      expect(onOpenAutoFocus).toHaveBeenCalledTimes(1);
      expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();
    });
  });
});
