import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";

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

function Example(props: ComponentProps<typeof Sheet>) {
  return (
    <Sheet {...props}>
      <SheetTrigger>Review & fix</SheetTrigger>
      <SheetContent>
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
});
