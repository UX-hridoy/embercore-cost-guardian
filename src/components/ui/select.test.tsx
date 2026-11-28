import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";

import { Label } from "./label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";

function Example({
  placeholder,
  invalid = false,
  ...props
}: ComponentProps<typeof Select> & { placeholder?: string; invalid?: boolean }) {
  return (
    <Select {...props}>
      <SelectTrigger aria-label="Idle for at least" aria-invalid={invalid || undefined}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="1h">1 hour</SelectItem>
        <SelectItem value="2h">2 hours</SelectItem>
        <SelectItem value="4h" disabled>
          4 hours
        </SelectItem>
        <SelectItem value="8h">8 hours</SelectItem>
      </SelectContent>
    </Select>
  );
}

describe("Select", () => {
  it("renders a closed combobox showing the chosen option", () => {
    render(<Example defaultValue="2h" />);

    const trigger = screen.getByRole("combobox", { name: "Idle for at least" });
    expect(trigger).toHaveTextContent("2 hours");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveAttribute("data-slot", "select-trigger");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("shows the placeholder until something is chosen", () => {
    render(<Example placeholder="Choose a time" />);

    const trigger = screen.getByRole("combobox", { name: "Idle for at least" });
    expect(trigger).toHaveTextContent("Choose a time");
    expect(trigger).toHaveAttribute("data-placeholder");
  });

  it("takes its name from a Label", () => {
    render(
      <>
        <Label htmlFor="mute">After actually busy</Label>
        <Select defaultValue="7d">
          <SelectTrigger id="mute">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7d">Mute 7 days</SelectItem>
          </SelectContent>
        </Select>
      </>,
    );

    expect(screen.getByRole("combobox", { name: "After actually busy" })).toHaveTextContent(
      "Mute 7 days",
    );
  });

  it("opens with Enter and lists every option, marking the chosen one", async () => {
    const user = userEvent.setup();
    render(<Example defaultValue="2h" />);

    await user.tab();
    expect(screen.getByRole("combobox", { name: "Idle for at least" })).toHaveFocus();
    await user.keyboard("{Enter}");

    const list = await screen.findByRole("listbox");
    expect(within(list).getAllByRole("option")).toHaveLength(4);
    expect(within(list).getByRole("option", { name: "2 hours" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(within(list).getByRole("option", { name: "1 hour" })).toHaveAttribute(
      "aria-selected",
      "false",
    );
  });

  it("opens with Space and with the down arrow", async () => {
    const user = userEvent.setup();
    render(<Example defaultValue="2h" />);

    await user.tab();
    await user.keyboard(" ");
    expect(await screen.findByRole("listbox")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    await user.keyboard("{ArrowDown}");
    expect(await screen.findByRole("listbox")).toBeInTheDocument();
  });

  it("chooses with the arrow keys and Enter, skipping a disabled option, and reports the value", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example defaultValue="2h" onValueChange={onValueChange} />);

    await user.tab();
    await user.keyboard("{Enter}");
    await screen.findByRole("listbox");
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("option", { name: "8 hours" })).toHaveFocus();
    await user.keyboard("{Enter}");

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("8h");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    const trigger = screen.getByRole("combobox", { name: "Idle for at least" });
    expect(trigger).toHaveTextContent("8 hours");
    expect(trigger).toHaveFocus();
  });

  it("jumps to an option when its first letters are typed", async () => {
    const user = userEvent.setup();
    render(<Example defaultValue="2h" />);

    await user.tab();
    await user.keyboard("{Enter}");
    await screen.findByRole("listbox");
    await user.keyboard("8");

    expect(screen.getByRole("option", { name: "8 hours" })).toHaveFocus();
  });

  it("closes on Escape without changing the value, and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example defaultValue="2h" onValueChange={onValueChange} />);

    await user.tab();
    await user.keyboard("{Enter}");
    await screen.findByRole("listbox");
    await user.keyboard("{ArrowUp}{Escape}");

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(onValueChange).not.toHaveBeenCalled();
    const trigger = screen.getByRole("combobox", { name: "Idle for at least" });
    expect(trigger).toHaveTextContent("2 hours");
    expect(trigger).toHaveFocus();
  });

  it("takes the trigger out of the Tab order only while the list is open", async () => {
    const user = userEvent.setup();
    render(<Example defaultValue="2h" />);

    const trigger = screen.getByRole("combobox", { name: "Idle for at least" });
    expect(trigger).not.toHaveAttribute("tabindex");

    await user.tab();
    await user.keyboard("{Enter}");
    await screen.findByRole("listbox");
    // The library hides the page behind the list; a hidden control must not be a Tab stop.
    expect(screen.getByRole("combobox", { hidden: true })).toHaveAttribute("tabindex", "-1");

    await user.keyboard("{Escape}");
    expect(trigger).not.toHaveAttribute("tabindex");
    expect(trigger).toHaveFocus();
  });

  it("can be held open from outside and reports requests to close", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Example defaultValue="2h" open onOpenChange={onOpenChange} />);

    expect(await screen.findByRole("listbox")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.getByRole("listbox")).toBeInTheDocument();
  });

  it("marks a disabled option for screen readers", async () => {
    const user = userEvent.setup();
    render(<Example defaultValue="2h" />);

    await user.tab();
    await user.keyboard("{Enter}");
    await screen.findByRole("listbox");

    expect(screen.getByRole("option", { name: "4 hours" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("cannot be opened when disabled", async () => {
    const user = userEvent.setup();
    render(<Example defaultValue="2h" disabled />);

    const trigger = screen.getByRole("combobox", { name: "Idle for at least" });
    await user.tab();
    await user.keyboard("{Enter}");

    expect(trigger).toBeDisabled();
    expect(trigger).not.toHaveFocus();
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("is announced as invalid in the error state", () => {
    render(<Example defaultValue="2h" invalid />);

    expect(screen.getByRole("combobox", { name: "Idle for at least" })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });
});
