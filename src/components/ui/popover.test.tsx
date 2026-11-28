import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";

import { Popover, PopoverContent, PopoverTrigger } from "./popover";

function Example(props: ComponentProps<typeof Popover>) {
  return (
    <Popover {...props}>
      <PopoverTrigger aria-label="Notifications">Bell</PopoverTrigger>
      <PopoverContent aria-labelledby="notifications-title">
        <p id="notifications-title">Notifications</p>
        <button type="button">Mark all read</button>
      </PopoverContent>
    </Popover>
  );
}

describe("Popover", () => {
  it("shows only its trigger until it is opened", () => {
    render(<Example />);

    const trigger = screen.getByRole("button", { name: "Notifications" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    expect(trigger).toHaveAttribute("data-slot", "popover-trigger");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens on a click as a named panel tied to its trigger", async () => {
    const user = userEvent.setup();
    render(<Example />);

    const trigger = screen.getByRole("button", { name: "Notifications" });
    await user.click(trigger);

    const panel = await screen.findByRole("dialog", { name: "Notifications" });
    expect(panel).toHaveAttribute("data-slot", "popover-content");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger).toHaveAttribute("aria-controls", panel.id);
  });

  it("opens with the keyboard and moves focus into the panel", async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.tab();
    await user.keyboard("{Enter}");

    await screen.findByRole("dialog");
    expect(screen.getByRole("button", { name: "Mark all read" })).toHaveFocus();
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
    expect(screen.getByRole("button", { name: "Notifications" })).toHaveFocus();
  });

  it("closes on a click outside", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Example defaultOpen />
        <p>Dashboard</p>
      </>,
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    await user.click(screen.getByText("Dashboard"));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("leaves the page behind it reachable", () => {
    render(
      <>
        <Example defaultOpen />
        <button type="button">Review & fix</button>
      </>,
    );

    expect(screen.getByRole("button", { name: "Review & fix" })).toBeInTheDocument();
  });
});
