import { render, screen } from "@testing-library/react";

import { SignalSparkline } from "./signal-sparkline";

const dropped = [92, 90, 94, 91, 93, 90, 92, 94, 91, 4, 4, 3, 4, 4, 5, 4, 4, 4];

function part(name: "before" | "after"): Element | null {
  return screen.getByRole("img").querySelector(`[data-slot=signal-sparkline-${name}]`);
}

describe("SignalSparkline", () => {
  it("is hidden from screen readers when it has no label", () => {
    const { container } = render(<SignalSparkline values={dropped} trend="dropped" />);

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });

  it("is one image named by its label", () => {
    render(
      <SignalSparkline
        values={dropped}
        trend="dropped"
        max={100}
        label="GPU use, last 48 hours: 4% since the job ended"
      />,
    );

    expect(
      screen.getByRole("img", { name: "GPU use, last 48 hours: 4% since the job ended" }),
    ).toBeInTheDocument();
  });

  it("is drawn on a grid of 4 units per reading, 16 units tall, stretched to its box", () => {
    render(<SignalSparkline values={dropped} trend="dropped" label="GPU use" />);

    const image = screen.getByRole("img");
    expect(image).toHaveAttribute("viewBox", "0 0 72 16");
    expect(image).toHaveAttribute("preserveAspectRatio", "none");
  });

  it("draws the readings before the change dim and the rest in the trend color", () => {
    render(<SignalSparkline values={[100, 100, 0, 0]} trend="dropped" label="GPU use" />);

    expect(part("before")).toHaveAttribute("d", "M1 16V2M5 16V2");
    expect(part("before")).toHaveClass("stroke-data-muted");
    expect(part("after")).toHaveAttribute("d", "M9 16V14M13 16V14");
    expect(part("after")).toHaveClass("stroke-data-secondary");
  });

  it("colors a signal that is still active in the brighter indigo", () => {
    render(<SignalSparkline values={[100, 100, 90, 95]} trend="steady" label="Network" />);

    expect(screen.getByRole("img")).toHaveAttribute("data-trend", "steady");
    expect(part("after")).toHaveClass("stroke-data-primary");
  });

  it("passes the scale and the change point on to the drawing", () => {
    render(
      <SignalSparkline values={[50, 50, 50]} trend="steady" max={100} splitAt={1} label="CPU" />,
    );

    expect(part("before")).toHaveAttribute("d", "M1 16V8");
    expect(part("after")).toHaveAttribute("d", "M5 16V8M9 16V8");
  });

  it("keeps its tick width on screen at any size", () => {
    render(<SignalSparkline values={dropped} trend="dropped" label="GPU use" />);

    expect(screen.getByRole("img")).toHaveClass("stroke-2", "*:[vector-effect:non-scaling-stroke]");
  });

  it("draws nothing for an empty list and keeps its name", () => {
    render(<SignalSparkline values={[]} trend="dropped" label="GPU use: no readings yet" />);

    expect(screen.getByRole("img", { name: "GPU use: no readings yet" })).toBeEmptyDOMElement();
  });

  it("draws a single reading as one tick", () => {
    render(<SignalSparkline values={[40]} trend="steady" label="GPU use" />);

    expect(part("before")).toBeNull();
    expect(part("after")).toHaveAttribute("d", "M1 16V2");
  });

  it("lets a caller set another size", () => {
    render(<SignalSparkline values={dropped} trend="dropped" label="GPU use" className="w-36" />);

    const image = screen.getByRole("img");
    expect(image).toHaveClass("w-36");
    expect(image).not.toHaveClass("w-18");
  });
});
