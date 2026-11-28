import { render, screen } from "@testing-library/react";

import { TickMeter } from "./tick-meter";

/** The filled part of the one meter on the page. */
function fill(): HTMLElement {
  const element = screen
    .getByRole("meter")
    .querySelector<HTMLElement>("[data-slot=tick-meter-fill]");
  if (!element) throw new Error("The meter has no fill");
  return element;
}

describe("TickMeter", () => {
  it("is hidden from screen readers when it has no label", () => {
    const { container } = render(<TickMeter value={40} />);

    expect(screen.queryByRole("meter")).not.toBeInTheDocument();
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });

  it("is a meter from 0 to 100, named by its label", () => {
    render(<TickMeter value={82} label="Budget used" />);

    const meter = screen.getByRole("meter", { name: "Budget used" });
    expect(meter).toHaveAttribute("aria-valuemin", "0");
    expect(meter).toHaveAttribute("aria-valuemax", "100");
    expect(meter).toHaveAttribute("aria-valuenow", "82");
  });

  it("reads the rounded percentage unless given the value in words", () => {
    const { rerender } = render(<TickMeter value={82.4} label="Budget used" />);
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuetext", "82%");

    rerender(<TickMeter value={82.4} label="Budget used" valueText="82% of budget used" />);
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuetext", "82% of budget used");
  });

  it("fills to the value as a share of its width", () => {
    render(<TickMeter value={35} label="Budget used" />);

    expect(fill()).toHaveStyle({ width: "35%" });
  });

  it("accepts a value that is not a multiple of 5", () => {
    render(<TickMeter value={82.4} label="Budget used" />);

    expect(fill()).toHaveStyle({ width: "82.4%" });
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuenow", "82.4");
  });

  it.each([
    ["0", 0, "0"],
    ["100", 100, "100"],
    ["a value below 0", -20, "0"],
    ["a value above 100", 140, "100"],
    ["a value that is not a number", Number.NaN, "0"],
  ])("shows %s inside 0 to 100", (_name, value, expected) => {
    render(<TickMeter value={value} label="Budget used" />);

    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuenow", expected);
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuetext", `${expected}%`);
    expect(fill()).toHaveStyle({ width: `${expected}%` });
  });

  it("uses the brand tone unless told otherwise", () => {
    render(<TickMeter value={50} label="Budget used" />);

    expect(screen.getByRole("meter")).toHaveAttribute("data-tone", "brand");
    expect(fill()).toHaveClass("text-data-primary");
  });

  it.each([
    ["wasted", "text-money-wasted"],
    ["warning", "text-status-warning"],
  ] as const)("colors the fill for the %s tone", (tone, className) => {
    render(<TickMeter value={50} tone={tone} label="Share" />);

    expect(screen.getByRole("meter")).toHaveAttribute("data-tone", tone);
    expect(fill()).toHaveClass(className);
  });

  it("hides the ticks from screen readers", () => {
    render(<TickMeter value={50} label="Budget used" />);

    expect(fill()).toHaveAttribute("aria-hidden", "true");
  });

  it("lets a caller set another size", () => {
    render(<TickMeter value={50} label="Budget used" className="w-full" />);

    const meter = screen.getByRole("meter");
    expect(meter).toHaveClass("w-full");
    expect(meter).not.toHaveClass("w-30");
  });
});
