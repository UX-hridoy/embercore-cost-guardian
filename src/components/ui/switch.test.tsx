import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { Label } from "./label";
import { Switch } from "./switch";

describe("Switch", () => {
  it("renders a switch that is off, named by aria-label", () => {
    render(<Switch aria-label="Pause Guardian" />);

    const control = screen.getByRole("switch", { name: "Pause Guardian" });
    expect(control).not.toBeChecked();
    expect(control).toHaveAttribute("data-state", "unchecked");
    expect(control).toHaveAttribute("data-slot", "switch");
  });

  it("starts on when defaultChecked is set", () => {
    render(<Switch aria-label="Pause Guardian" defaultChecked />);

    const control = screen.getByRole("switch", { name: "Pause Guardian" });
    expect(control).toBeChecked();
    expect(control).toHaveAttribute("data-state", "checked");
  });

  it("switches with the mouse and reports each change", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(<Switch aria-label="Pause Guardian" onCheckedChange={onCheckedChange} />);

    const control = screen.getByRole("switch", { name: "Pause Guardian" });
    await user.click(control);
    expect(control).toBeChecked();

    await user.click(control);
    expect(control).not.toBeChecked();
    expect(onCheckedChange.mock.calls).toEqual([[true], [false]]);
  });

  it("switches with Space and Enter", async () => {
    const user = userEvent.setup();
    render(<Switch aria-label="Pause Guardian" />);

    const control = screen.getByRole("switch", { name: "Pause Guardian" });
    await user.tab();
    expect(control).toHaveFocus();

    await user.keyboard(" ");
    expect(control).toBeChecked();

    await user.keyboard("{Enter}");
    expect(control).not.toBeChecked();
  });

  it("takes its name from a Label, its description from aria-describedby, and switches when the label is clicked", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Label htmlFor="hard-stop">Hard stop at 100%</Label>
        <p id="hard-stop-help">Stops unprotected jobs without asking.</p>
        <Switch id="hard-stop" aria-describedby="hard-stop-help" />
      </>,
    );

    const control = screen.getByRole("switch", { name: "Hard stop at 100%" });
    expect(control).toHaveAccessibleDescription("Stops unprotected jobs without asking.");

    await user.click(screen.getByText("Hard stop at 100%"));
    expect(control).toBeChecked();
  });

  it("follows the checked prop when controlled from outside", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(
      <Switch aria-label="Pause Guardian" checked={false} onCheckedChange={onCheckedChange} />,
    );

    const control = screen.getByRole("switch", { name: "Pause Guardian" });
    await user.click(control);

    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(control).not.toBeChecked();
  });

  it("cannot be switched when disabled", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(<Switch aria-label="Pause Guardian" disabled onCheckedChange={onCheckedChange} />);

    const control = screen.getByRole("switch", { name: "Pause Guardian" });
    await user.click(control);

    expect(control).toBeDisabled();
    expect(control).not.toBeChecked();
    expect(onCheckedChange).not.toHaveBeenCalled();
  });
});
