import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Bold } from "lucide-react";

import { Icon } from "./icon";
import { Toggle } from "./toggle";

describe("Toggle", () => {
  it("renders a button that is not pressed, with its label as the name", () => {
    render(<Toggle>Bold</Toggle>);

    const toggle = screen.getByRole("button", { name: "Bold" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(toggle).toHaveAttribute("data-state", "off");
  });

  it("uses the default variant and size unless told otherwise", () => {
    render(<Toggle>Bold</Toggle>);

    const toggle = screen.getByRole("button", { name: "Bold" });
    expect(toggle).toHaveAttribute("data-variant", "default");
    expect(toggle).toHaveAttribute("data-size", "default");
  });

  it.each([
    ["default", "default"],
    ["default", "sm"],
    ["outline", "default"],
    ["outline", "sm"],
  ] as const)("applies the %s variant at the %s size", (variant, size) => {
    render(
      <Toggle variant={variant} size={size}>
        Bold
      </Toggle>,
    );

    const toggle = screen.getByRole("button", { name: "Bold" });
    expect(toggle).toHaveAttribute("data-variant", variant);
    expect(toggle).toHaveAttribute("data-size", size);
  });

  it("switches on and off with the mouse and reports each change", async () => {
    const user = userEvent.setup();
    const onPressedChange = vi.fn();
    render(<Toggle onPressedChange={onPressedChange}>Bold</Toggle>);

    const toggle = screen.getByRole("button", { name: "Bold" });
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(toggle).toHaveAttribute("data-state", "on");

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(onPressedChange.mock.calls).toEqual([[true], [false]]);
  });

  it("switches with Space and Enter", async () => {
    const user = userEvent.setup();
    render(<Toggle>Bold</Toggle>);

    const toggle = screen.getByRole("button", { name: "Bold" });
    await user.tab();
    expect(toggle).toHaveFocus();

    await user.keyboard(" ");
    expect(toggle).toHaveAttribute("aria-pressed", "true");

    await user.keyboard("{Enter}");
    expect(toggle).toHaveAttribute("aria-pressed", "false");
  });

  it("starts on when defaultPressed is set", () => {
    render(<Toggle defaultPressed>Bold</Toggle>);

    expect(screen.getByRole("button", { name: "Bold" })).toHaveAttribute("aria-pressed", "true");
  });

  it("cannot be switched when disabled", async () => {
    const user = userEvent.setup();
    const onPressedChange = vi.fn();
    render(
      <Toggle disabled onPressedChange={onPressedChange}>
        Bold
      </Toggle>,
    );

    const toggle = screen.getByRole("button", { name: "Bold" });
    await user.click(toggle);

    expect(toggle).toBeDisabled();
    expect(onPressedChange).not.toHaveBeenCalled();
  });

  it("takes its name from aria-label when it holds only an icon", () => {
    const { container } = render(
      <Toggle aria-label="Bold">
        <Icon icon={Bold} />
      </Toggle>,
    );

    expect(screen.getByRole("button", { name: "Bold" })).toBeInTheDocument();
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });
});
