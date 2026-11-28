import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";

import { RadioGroup, RadioGroupItem } from "./radio-group";

function Example({
  protectDisabled = false,
  ...props
}: ComponentProps<typeof RadioGroup> & { protectDisabled?: boolean }) {
  return (
    <RadioGroup aria-label="Reason for dismissing" {...props}>
      <RadioGroupItem
        value="busy"
        label="It is actually busy"
        description="Mutes idle findings here for 7 days."
      />
      <RadioGroupItem
        value="protect"
        label="Protect it"
        description="Guardian never flags or touches it again."
        disabled={protectDisabled}
      />
      <RadioGroupItem value="later" label="Not now" />
    </RadioGroup>
  );
}

/**
 * Presses an arrow key the way a person does: down, a moment, then up.
 * The library moves focus a tick after the key goes down and chooses the
 * option only while the key is still held, so a key that goes down and up
 * in the same instant would move focus without choosing.
 */
async function pressArrow(user: ReturnType<typeof userEvent.setup>, key: "ArrowDown" | "ArrowUp") {
  await user.keyboard(`{${key}>}`);
  await user.keyboard(`{/${key}}`);
}

describe("RadioGroup", () => {
  it("renders a named group of radio buttons, none chosen", () => {
    render(<Example />);

    expect(screen.getByRole("radiogroup", { name: "Reason for dismissing" })).toBeInTheDocument();
    const options = screen.getAllByRole("radio");
    expect(options).toHaveLength(3);
    for (const option of options) expect(option).not.toBeChecked();
  });

  it("names each option by its title and describes it by its description", () => {
    render(<Example />);

    expect(screen.getByRole("radio", { name: "It is actually busy" })).toHaveAccessibleDescription(
      "Mutes idle findings here for 7 days.",
    );
    expect(screen.getByRole("radio", { name: "Protect it" })).toHaveAccessibleDescription(
      "Guardian never flags or touches it again.",
    );
    expect(screen.getByRole("radio", { name: "Not now" })).not.toHaveAttribute("aria-describedby");
  });

  it("starts with the default value chosen", () => {
    render(<Example defaultValue="busy" />);

    expect(screen.getByRole("radio", { name: "It is actually busy" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Protect it" })).not.toBeChecked();
  });

  it("chooses an option with the mouse, on the circle or on its title, and reports it", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example defaultValue="busy" onValueChange={onValueChange} />);

    await user.click(screen.getByRole("radio", { name: "Protect it" }));
    expect(screen.getByRole("radio", { name: "Protect it" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "It is actually busy" })).not.toBeChecked();

    await user.click(screen.getByText("Not now"));
    expect(screen.getByRole("radio", { name: "Not now" })).toBeChecked();
    expect(onValueChange.mock.calls).toEqual([["protect"], ["later"]]);
  });

  it("moves between options with the arrow keys, choosing as it goes, and wraps around", async () => {
    const user = userEvent.setup();
    render(<Example defaultValue="busy" />);

    await user.tab();
    expect(screen.getByRole("radio", { name: "It is actually busy" })).toHaveFocus();

    await pressArrow(user, "ArrowDown");
    expect(screen.getByRole("radio", { name: "Protect it" })).toHaveFocus();
    expect(screen.getByRole("radio", { name: "Protect it" })).toBeChecked();

    await pressArrow(user, "ArrowDown");
    await pressArrow(user, "ArrowDown");
    expect(screen.getByRole("radio", { name: "It is actually busy" })).toHaveFocus();
    expect(screen.getByRole("radio", { name: "It is actually busy" })).toBeChecked();

    await pressArrow(user, "ArrowUp");
    expect(screen.getByRole("radio", { name: "Not now" })).toBeChecked();
  });

  it("is one stop for the Tab key", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Example defaultValue="protect" />
        <button type="button">Dismiss</button>
      </>,
    );

    await user.tab();
    expect(screen.getByRole("radio", { name: "Protect it" })).toHaveFocus();

    await user.tab();
    expect(screen.getByRole("button", { name: "Dismiss" })).toHaveFocus();
  });

  it("skips a disabled option with the arrow keys and ignores clicks on it", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example defaultValue="busy" protectDisabled onValueChange={onValueChange} />);

    const disabledOption = screen.getByRole("radio", { name: "Protect it" });
    expect(disabledOption).toBeDisabled();

    await user.click(disabledOption);
    await user.click(screen.getByText("Protect it"));
    expect(onValueChange).not.toHaveBeenCalled();

    await user.tab();
    await pressArrow(user, "ArrowDown");
    expect(screen.getByRole("radio", { name: "Not now" })).toHaveFocus();
    expect(screen.getByRole("radio", { name: "Not now" })).toBeChecked();
  });

  it("switches every option off when the group is disabled", () => {
    render(<Example disabled />);

    for (const option of screen.getAllByRole("radio")) expect(option).toBeDisabled();
  });

  it("renders only the circle, named by aria-label, when an option has no label", () => {
    const { container } = render(
      <RadioGroup aria-label="Reason for dismissing">
        <RadioGroupItem value="busy" aria-label="It is actually busy" />
      </RadioGroup>,
    );

    expect(screen.getByRole("radio", { name: "It is actually busy" })).toBeInTheDocument();
    expect(container.querySelector("label")).not.toBeInTheDocument();
  });
});
