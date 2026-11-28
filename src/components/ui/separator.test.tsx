import { render, screen } from "@testing-library/react";

import { Separator } from "./separator";

describe("Separator", () => {
  it("is horizontal and hidden from screen readers by default", () => {
    const { container } = render(<Separator />);

    const line = container.querySelector("[data-slot='separator']");
    expect(line).toHaveAttribute("data-orientation", "horizontal");
    expect(line).toHaveAttribute("role", "none");
    expect(screen.queryByRole("separator")).not.toBeInTheDocument();
  });

  it("can be vertical", () => {
    const { container } = render(<Separator orientation="vertical" />);

    expect(container.querySelector("[data-slot='separator']")).toHaveAttribute(
      "data-orientation",
      "vertical",
    );
  });

  it("is announced as a separator when it is not decorative", () => {
    render(<Separator decorative={false} />);

    expect(screen.getByRole("separator")).toBeInTheDocument();
  });

  it("tells screen readers when a real separator is vertical", () => {
    render(<Separator decorative={false} orientation="vertical" />);

    expect(screen.getByRole("separator")).toHaveAttribute("aria-orientation", "vertical");
  });
});
