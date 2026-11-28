import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TriangleAlert } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "./dropdown-menu";
import { Icon } from "./icon";

type ExampleProps = {
  onDismiss?: () => void;
  onProtect?: () => void;
  onOpenChange?: (open: boolean) => void;
};

function Example({ onDismiss, onProtect, onOpenChange }: ExampleProps) {
  return (
    <DropdownMenu onOpenChange={onOpenChange}>
      <DropdownMenuTrigger>More</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuGroup label="This finding">
          <DropdownMenuItem onSelect={onDismiss}>Dismiss…</DropdownMenuItem>
          <DropdownMenuItem onSelect={onProtect} disabled>
            Mark as protected
          </DropdownMenuItem>
          <DropdownMenuItem>
            Undo
            <DropdownMenuShortcut>4:12 left</DropdownMenuShortcut>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive">
          <Icon icon={TriangleAlert} />
          Stop without snapshot…
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

async function openWithKeyboard(user: ReturnType<typeof userEvent.setup>) {
  await user.tab();
  await user.keyboard("{Enter}");
  return screen.findByRole("menu");
}

describe("DropdownMenu", () => {
  it("shows only its trigger until it is opened", () => {
    render(<Example />);

    const trigger = screen.getByRole("button", { name: "More" });
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveAttribute("data-slot", "dropdown-menu-trigger");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("opens on a click as a menu named by its trigger, listing every item", async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.click(screen.getByRole("button", { name: "More" }));

    const menu = await screen.findByRole("menu", { name: "More" });
    expect(menu).toHaveAttribute("data-slot", "dropdown-menu-content");
    expect(within(menu).getAllByRole("menuitem")).toHaveLength(4);
    expect(within(menu).getByRole("separator")).toHaveAttribute(
      "data-slot",
      "dropdown-menu-separator",
    );
  });

  it("opens with Enter, Space and the down arrow, focusing the first item", async () => {
    const user = userEvent.setup();
    render(<Example />);

    await openWithKeyboard(user);
    expect(screen.getByRole("menuitem", { name: "Dismiss…" })).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    await user.keyboard(" ");
    expect(await screen.findByRole("menu")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    await user.keyboard("{ArrowDown}");
    expect(await screen.findByRole("menu")).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Dismiss…" })).toHaveFocus();
  });

  it("moves with the arrow keys, Home and End, skipping a disabled item", async () => {
    const user = userEvent.setup();
    render(<Example />);
    await openWithKeyboard(user);

    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: /^Undo/ })).toHaveFocus();
    await user.keyboard("{End}");
    expect(screen.getByRole("menuitem", { name: "Stop without snapshot…" })).toHaveFocus();
    await user.keyboard("{Home}");
    expect(screen.getByRole("menuitem", { name: "Dismiss…" })).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("menuitem", { name: "Dismiss…" })).toHaveFocus();
  });

  it("jumps to an item when its first letters are typed", async () => {
    const user = userEvent.setup();
    render(<Example />);
    await openWithKeyboard(user);

    await user.keyboard("s");

    expect(screen.getByRole("menuitem", { name: "Stop without snapshot…" })).toHaveFocus();
  });

  it("runs an item with Enter, closes, and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    render(<Example onDismiss={onDismiss} />);
    await openWithKeyboard(user);

    await user.keyboard("{Enter}");

    expect(onDismiss).toHaveBeenCalledOnce();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "More" })).toHaveFocus();
  });

  it("does not run a disabled item", async () => {
    const user = userEvent.setup();
    const onProtect = vi.fn();
    render(<Example onProtect={onProtect} />);
    await openWithKeyboard(user);

    const item = screen.getByRole("menuitem", { name: "Mark as protected" });
    expect(item).toHaveAttribute("aria-disabled", "true");
    await user.click(item);

    expect(onProtect).not.toHaveBeenCalled();
  });

  it("closes on Escape without running anything, and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    const onOpenChange = vi.fn();
    render(<Example onDismiss={onDismiss} onOpenChange={onOpenChange} />);
    await openWithKeyboard(user);

    const trigger = screen.getByText("More");
    expect(trigger).toHaveAttribute("tabindex", "-1");
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(onDismiss).not.toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(trigger).toHaveFocus();
    expect(trigger).not.toHaveAttribute("tabindex");
  });

  it("names a group by its label", async () => {
    const user = userEvent.setup();
    render(<Example />);
    await openWithKeyboard(user);

    const group = screen.getByRole("group", { name: "This finding" });
    expect(within(group).getAllByRole("menuitem")).toHaveLength(3);
    expect(screen.getByText("This finding")).toHaveAttribute("data-slot", "dropdown-menu-label");
  });

  it("marks the destructive item and hides its icon from screen readers", async () => {
    const user = userEvent.setup();
    render(<Example />);
    await openWithKeyboard(user);

    const destructive = screen.getByRole("menuitem", { name: "Stop without snapshot…" });
    expect(destructive).toHaveAttribute("data-variant", "destructive");
    expect(destructive.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("menuitem", { name: "Dismiss…" })).toHaveAttribute(
      "data-variant",
      "default",
    );
  });

  it("puts the shortcut note inside its item", async () => {
    const user = userEvent.setup();
    render(<Example />);
    await openWithKeyboard(user);

    expect(screen.getByText("4:12 left")).toHaveAttribute("data-slot", "dropdown-menu-shortcut");
  });
});
