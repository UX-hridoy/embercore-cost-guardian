import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { Input } from "./input";
import { Label } from "./label";

describe("Input", () => {
  it("renders a text field named by aria-label", () => {
    render(<Input aria-label="Search clusters" placeholder="Search clusters" />);

    const input = screen.getByRole("textbox", { name: "Search clusters" });
    expect(input).toHaveAttribute("type", "text");
    expect(input).toHaveAttribute("data-slot", "input");
    expect(input).toHaveAttribute("placeholder", "Search clusters");
  });

  it("takes its name from a Label", () => {
    render(
      <>
        <Label htmlFor="limit">New monthly limit</Label>
        <Input id="limit" defaultValue="$14,000" />
      </>,
    );

    expect(screen.getByRole("textbox", { name: "New monthly limit" })).toHaveValue("$14,000");
  });

  it("can be reached with Tab and typed in, reporting each change", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Input aria-label="Warn me" onChange={onChange} />);

    const input = screen.getByRole("textbox", { name: "Warn me" });
    await user.tab();
    expect(input).toHaveFocus();

    await user.keyboard("80%");
    expect(input).toHaveValue("80%");
    expect(onChange).toHaveBeenCalledTimes(3);
  });

  it("reads its description to screen readers", () => {
    render(
      <>
        <Input aria-label="Warn me" aria-describedby="help" />
        <p id="help">Guardian sends an alert.</p>
      </>,
    );

    expect(screen.getByRole("textbox", { name: "Warn me" })).toHaveAccessibleDescription(
      "Guardian sends an alert.",
    );
  });

  it("is announced as invalid, with its error message, in the error state", () => {
    render(
      <>
        <Input aria-label="Warn me" defaultValue="120%" aria-invalid aria-describedby="error" />
        <p id="error">Must be below 95%.</p>
      </>,
    );

    const input = screen.getByRole("textbox", { name: "Warn me" });
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription("Must be below 95%.");
  });

  it("is not invalid unless told so", () => {
    render(<Input aria-label="Warn me" />);

    expect(screen.getByRole("textbox", { name: "Warn me" })).toBeValid();
  });

  it("cannot be typed in or focused when disabled", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Input aria-label="Monthly limit" disabled onChange={onChange} />);

    const input = screen.getByRole("textbox", { name: "Monthly limit" });
    await user.tab();
    await user.type(input, "5");

    expect(input).toBeDisabled();
    expect(input).not.toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("accepts another type", () => {
    render(<Input aria-label="Email" type="email" />);

    expect(screen.getByRole("textbox", { name: "Email" })).toHaveAttribute("type", "email");
  });
});
