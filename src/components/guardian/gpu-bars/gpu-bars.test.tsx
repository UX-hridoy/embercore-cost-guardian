import { render, screen } from "@testing-library/react";

import { GpuBars } from "./gpu-bars";

/** The filled parts of the bars, left to right. */
function levels(): HTMLElement[] {
  return Array.from(
    screen.getByRole("img").querySelectorAll<HTMLElement>("[data-slot=gpu-bar-level]"),
  );
}

describe("GpuBars", () => {
  it("is hidden from screen readers when it has no label", () => {
    const { container } = render(<GpuBars state="idle" utilization={[4, 3, 6]} />);

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });

  it("is one image named by its label", () => {
    render(<GpuBars state="idle" utilization={[4, 3, 6]} label="3 of 3 GPUs idle" />);

    expect(screen.getByRole("img", { name: "3 of 3 GPUs idle" })).toBeInTheDocument();
  });

  it("draws one bar per GPU, each as tall as its utilization", () => {
    render(<GpuBars state="busy" utilization={[92, 50.5, 10]} label="3 GPUs" />);

    expect(levels().map((level) => level.style.height)).toEqual(["92%", "50.5%", "10%"]);
  });

  it("draws at most four bars", () => {
    render(<GpuBars state="busy" utilization={[90, 91, 92, 93, 94, 95]} label="6 GPUs" />);

    expect(levels().map((level) => level.style.height)).toEqual(["90%", "91%", "92%", "93%"]);
  });

  it("draws no bars for an empty list and keeps its name", () => {
    render(<GpuBars state="busy" utilization={[]} label="No GPUs" />);

    expect(screen.getByRole("img", { name: "No GPUs" })).toBeEmptyDOMElement();
  });

  it.each([
    ["0", 0, "0%"],
    ["100", 100, "100%"],
    ["a value below 0", -20, "0%"],
    ["a value above 100", 140, "100%"],
    ["a value that is not a number", Number.NaN, "0%"],
  ])("shows %s inside 0 to 100", (_name, value, expected) => {
    render(<GpuBars state="busy" utilization={[value]} label="1 GPU" />);

    expect(levels()[0]).toHaveStyle({ height: expected });
  });

  it("keeps a visible mark for a GPU at 0%", () => {
    render(<GpuBars state="idle" utilization={[0]} label="1 GPU idle" />);

    expect(levels()[0]).toHaveClass("min-h-0.75");
  });

  it.each([
    ["busy", "bg-data-track", "bg-data-primary"],
    ["idle", "bg-money-wasted-subtle", "bg-money-wasted"],
  ] as const)("colors the %s state", (state, trackClass, levelClass) => {
    render(<GpuBars state={state} utilization={[50]} label="1 GPU" />);

    expect(screen.getByRole("img")).toHaveAttribute("data-state", state);
    expect(levels()[0]).toHaveClass(levelClass);
    expect(levels()[0]?.parentElement).toHaveClass(trackClass);
  });

  it("passes a class to the outer element", () => {
    render(<GpuBars state="busy" utilization={[50]} label="1 GPU" className="self-center" />);

    expect(screen.getByRole("img")).toHaveClass("self-center");
  });
});
