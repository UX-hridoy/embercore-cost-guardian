import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { Input } from "./input";
import { Label } from "./label";

describe("Label", () => {
  it("renders its text in a label element", () => {
    render(<Label>New monthly limit</Label>);

    const label = screen.getByText("New monthly limit");
    expect(label.tagName).toBe("LABEL");
    expect(label).toHaveAttribute("data-slot", "label");
  });

  it("gives the control it points at its accessible name", () => {
    render(
      <>
        <Label htmlFor="limit">New monthly limit</Label>
        <Input id="limit" />
      </>,
    );

    expect(screen.getByRole("textbox", { name: "New monthly limit" })).toBeInTheDocument();
  });

  it("moves focus to its control when clicked", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Label htmlFor="limit">New monthly limit</Label>
        <Input id="limit" />
      </>,
    );

    await user.click(screen.getByText("New monthly limit"));

    expect(screen.getByRole("textbox", { name: "New monthly limit" })).toHaveFocus();
  });

  it("keeps a className passed by the caller", () => {
    render(<Label className="leading-5">Name</Label>);

    expect(screen.getByText("Name")).toHaveClass("leading-5");
  });
});
