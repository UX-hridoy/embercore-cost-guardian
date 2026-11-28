import { render, screen } from "@testing-library/react";

import { Metric } from "./metric";

describe("Metric", () => {
  it("renders the label and the value", () => {
    render(<Metric label="Spent" value="$8,240.00" />);

    expect(screen.getByText("Spent")).toBeInTheDocument();
    expect(screen.getByText("$8,240.00")).toBeInTheDocument();
  });

  it("is read as one item: a term, then its definition", () => {
    const { container } = render(<Metric label="Wasted so far" value="$214.20" tone="wasted" />);

    const list = container.querySelector("dl");
    expect(list).not.toBeNull();
    expect(screen.getByRole("term")).toHaveTextContent("Wasted so far");
    expect(screen.getByRole("definition")).toHaveTextContent("$214.20");
    expect(list?.firstElementChild).toBe(screen.getByRole("term"));
  });

  it("shows the value exactly as given, without formatting it", () => {
    render(<Metric label="Left of $10,000" value="$1,760.00" />);

    expect(screen.getByRole("definition")).toHaveTextContent(/^\$1,760\.00$/);
  });

  it("uses the neutral tone unless told otherwise", () => {
    const { container } = render(<Metric label="Spent" value="$8,240.00" />);

    expect(container.querySelector("dl")).toHaveAttribute("data-tone", "neutral");
    expect(screen.getByText("$8,240.00")).toHaveClass("text-foreground");
  });

  it.each([
    ["wasted", "text-money-wasted"],
    ["danger", "text-status-danger"],
  ] as const)("colors only the value for the %s tone", (tone, className) => {
    const { container } = render(<Metric label="Over by" value="$12.40" tone={tone} />);

    expect(container.querySelector("dl")).toHaveAttribute("data-tone", tone);
    expect(screen.getByText("$12.40")).toHaveClass(className);
    expect(screen.getByText("Over by")).toHaveClass("text-muted-foreground");
  });

  it("has no suffix unless given one", () => {
    const { container } = render(<Metric label="Confidence" value="High" />);

    expect(container.querySelector("[data-slot=metric-suffix]")).toBeNull();
  });

  it("puts the suffix after the value, inside the same definition", () => {
    render(<Metric label="Confidence" value="High" suffix="· 5 of 5 signals" />);

    expect(screen.getByRole("definition")).toHaveTextContent("High· 5 of 5 signals");
    expect(screen.getByText("· 5 of 5 signals")).toHaveClass("text-muted-foreground");
  });

  it("lets a caller add a class name", () => {
    const { container } = render(<Metric label="Spent" value="$8,240.00" className="ml-2" />);

    expect(container.querySelector("dl")).toHaveClass("ml-2");
  });
});
