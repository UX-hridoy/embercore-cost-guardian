import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { Checkbox } from "./checkbox";

describe("Checkbox", () => {
  it("renders an unticked checkbox named by its label", () => {
    render(<Checkbox label="eval-runner" />);

    const box = screen.getByRole("checkbox", { name: "eval-runner" });
    expect(box).not.toBeChecked();
    expect(box).toHaveAttribute("data-state", "unchecked");
    expect(box).toHaveAttribute("data-slot", "checkbox");
  });

  it("reads its description to screen readers, apart from its name", () => {
    render(<Checkbox label="eval-runner" description="1 × A100 · steady" />);

    const box = screen.getByRole("checkbox", { name: "eval-runner" });
    expect(box).toHaveAccessibleDescription("1 × A100 · steady");
  });

  it("has no description link when there is no description", () => {
    render(<Checkbox label="eval-runner" />);

    expect(screen.getByRole("checkbox", { name: "eval-runner" })).not.toHaveAttribute(
      "aria-describedby",
    );
  });

  it("starts ticked when defaultChecked is set, with a decorative tick", () => {
    const { container } = render(<Checkbox label="eval-runner" defaultChecked />);

    expect(screen.getByRole("checkbox", { name: "eval-runner" })).toBeChecked();
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("ticks and unticks with the mouse and reports each change", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(<Checkbox label="eval-runner" onCheckedChange={onCheckedChange} />);

    const box = screen.getByRole("checkbox", { name: "eval-runner" });
    await user.click(box);
    expect(box).toBeChecked();

    await user.click(box);
    expect(box).not.toBeChecked();
    expect(onCheckedChange.mock.calls).toEqual([[true], [false]]);
  });

  it("ticks when its label is clicked", async () => {
    const user = userEvent.setup();
    render(<Checkbox label="eval-runner" description="1 × A100 · steady" />);

    await user.click(screen.getByText("eval-runner"));

    expect(screen.getByRole("checkbox", { name: "eval-runner" })).toBeChecked();
  });

  it("ticks with Space", async () => {
    const user = userEvent.setup();
    render(<Checkbox label="eval-runner" />);

    const box = screen.getByRole("checkbox", { name: "eval-runner" });
    await user.tab();
    expect(box).toHaveFocus();

    await user.keyboard(" ");
    expect(box).toBeChecked();
  });

  it("stays ticked and cannot be changed when ticked and disabled", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(
      <Checkbox
        label="prod-inference"
        description="Already protected"
        defaultChecked
        disabled
        onCheckedChange={onCheckedChange}
      />,
    );

    const box = screen.getByRole("checkbox", { name: "prod-inference" });
    await user.click(box);
    await user.click(screen.getByText("prod-inference"));

    expect(box).toBeDisabled();
    expect(box).toBeChecked();
    expect(box).toHaveAccessibleDescription("Already protected");
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it("is skipped by the Tab key when disabled", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Checkbox label="prod-inference" disabled />
        <Checkbox label="eval-runner" />
      </>,
    );

    await user.tab();

    expect(screen.getByRole("checkbox", { name: "eval-runner" })).toHaveFocus();
  });

  it("renders only the box, named by aria-label, when it has no label", () => {
    const { container } = render(<Checkbox aria-label="Select eval-runner" />);

    expect(screen.getByRole("checkbox", { name: "Select eval-runner" })).toBeInTheDocument();
    expect(container.querySelector("[data-slot='checkbox-field']")).not.toBeInTheDocument();
    expect(container.querySelector("label")).not.toBeInTheDocument();
  });

  it("uses the id it is given, so an outside label can point at it", () => {
    render(<Checkbox id="protect-eval" label="eval-runner" description="steady" />);

    const box = screen.getByRole("checkbox", { name: "eval-runner" });
    expect(box).toHaveAttribute("id", "protect-eval");
    expect(box).toHaveAttribute("aria-describedby", "protect-eval-description");
  });
});
