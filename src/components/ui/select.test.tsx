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

  describe("trigger looks", () => {
    function Look({
      appearance,
      size,
    }: Pick<ComponentProps<typeof SelectTrigger>, "appearance" | "size">) {
      return (
        <Select defaultValue="10">
          <SelectTrigger aria-label="Rows per page" appearance={appearance} size={size}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="10">10</SelectItem>
            <SelectItem value="25">25</SelectItem>
          </SelectContent>
        </Select>
      );
    }

    function trigger(): HTMLElement {
      return screen.getByRole("combobox", { name: "Rows per page" });
    }

    function chevron(): SVGElement {
      const icon = trigger().querySelector("svg");
      if (!icon) throw new Error("The trigger has no chevron");
      return icon;
    }

    it("is a 36px field by default, with a muted chevron", () => {
      render(<Look />);

      expect(trigger()).toHaveAttribute("data-appearance", "field");
      expect(trigger()).toHaveAttribute("data-size", "default");
      expect(trigger()).toHaveClass("h-9", "rounded-md", "px-2.75", "text-sm");
      expect(chevron()).toHaveClass("text-muted-foreground");
    });

    it("is a 32px field at size sm", () => {
      render(<Look size="sm" />);

      expect(trigger()).toHaveAttribute("data-size", "sm");
      expect(trigger()).toHaveClass("h-8", "rounded-md", "px-2.75", "text-sm");
      expect(trigger()).not.toHaveClass("h-9");
    });

    it.each([
      ["default", ["h-9", "px-3.75", "text-sm"]],
      ["sm", ["h-8", "px-2.75", "text-xs"]],
    ] as const)(
      "looks like the outline Button at size %s, chevron in the text color",
      (size, classes) => {
        render(<Look appearance="button" size={size} />);

        expect(trigger()).toHaveAttribute("data-appearance", "button");
        expect(trigger()).toHaveClass(
          ...classes,
          "rounded-lg",
          "font-medium",
          "border-input",
          "bg-input/30",
          "justify-between",
        );
        expect(trigger()).not.toHaveClass("rounded-md", "justify-center");
        expect(chevron()).not.toHaveClass("text-muted-foreground");
      },
    );

    it("keeps the combobox role, name and keyboard behavior in the button look", async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(
        <Select defaultValue="10" onValueChange={onValueChange}>
          <SelectTrigger aria-label="Rows per page" appearance="button" size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="10">10</SelectItem>
            <SelectItem value="25">25</SelectItem>
          </SelectContent>
        </Select>,
      );

      await user.tab();
      expect(trigger()).toHaveFocus();
      await user.keyboard("{Enter}");
      await screen.findByRole("listbox");
      await user.keyboard("{ArrowDown}{Enter}");

      expect(onValueChange).toHaveBeenCalledExactlyOnceWith("25");
      expect(trigger()).toHaveTextContent("25");
    });

    it("marks the button look invalid and disabled like the field", () => {
      render(
        <Select defaultValue="10" disabled>
          <SelectTrigger aria-label="Rows per page" appearance="button" aria-invalid>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="10">10</SelectItem>
          </SelectContent>
        </Select>,
      );

      expect(trigger()).toBeDisabled();
      expect(trigger()).toHaveAttribute("aria-invalid", "true");
      expect(trigger()).toHaveClass("aria-invalid:border-destructive");
    });
  });
});
