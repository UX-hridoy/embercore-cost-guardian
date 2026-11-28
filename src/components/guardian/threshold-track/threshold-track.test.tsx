import { render, screen } from "@testing-library/react";

import { ThresholdTrack } from "./threshold-track";

const base = {
  spent: 8240,
  budget: 10000,
  startLabel: "$0",
  endLabel: "$10,000 · Hard stop off",
  label: "Budget used",
  valueText: "82% of $10,000 used; warns at 80%, proposes a pause at 95%",
};
const warn = { percent: 80, label: "Warn 80%" };
const pause = { percent: 95, label: "Pause 95%" };

function slots(container: HTMLElement, name: string): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(`[data-slot=${name}]`));
}

describe("ThresholdTrack", () => {
  it("is one meter named by its label, read as the sentence it was given", () => {
    render(<ThresholdTrack {...base} warn={warn} pause={pause} />);

    const meter = screen.getByRole("meter", { name: "Budget used" });
    expect(meter).toHaveAttribute("aria-valuetext", base.valueText);
    expect(meter).toHaveAttribute("aria-valuemin", "0");
    expect(meter).toHaveAttribute("aria-valuemax", "100");
  });

  it("fills the meter to spent divided by budget", () => {
    const { container } = render(<ThresholdTrack {...base} />);

    expect(Number(screen.getByRole("meter").getAttribute("aria-valuenow"))).toBeCloseTo(82.4);
    expect(slots(container, "tick-meter-fill")[0]?.style.width).toMatch(/^82\.4\d*%$/);
  });

  it.each([
    ["over budget", 11350, 10000, "100"],
    ["nothing spent", 0, 10000, "0"],
    ["no budget", 8240, 0, "0"],
  ])("keeps the fill inside the track when %s", (_case, spent, budget, expected) => {
    render(<ThresholdTrack {...base} spent={spent} budget={budget} />);

    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuenow", expected);
  });

  it("draws a line and a label for each threshold, at its position", () => {
    const { container } = render(<ThresholdTrack {...base} warn={warn} pause={pause} />);

    const markers = slots(container, "threshold-marker");
    expect(markers.map((marker) => marker.style.left)).toEqual([
      "min(80%, 100% - 1px)",
      "min(95%, 100% - 1px)",
    ]);
    expect(slots(container, "threshold-label").map((label) => label.textContent)).toEqual([
      "Warn 80%",
      "Pause 95%",
    ]);
  });

  it("ends the label box on the last line, and the earlier label's box on its own line", () => {
    const { container } = render(<ThresholdTrack {...base} warn={warn} pause={pause} />);

    const [labels] = slots(container, "threshold-labels");
    const [warnLabel, pauseLabel] = slots(container, "threshold-label");
    expect(labels?.style.width).toBe("95%");
    expect(Number.parseFloat(warnLabel?.style.flexBasis ?? "")).toBeCloseTo((80 / 95) * 100);
    expect(pauseLabel).toHaveClass("ml-auto");
  });

  it("lets the earlier label give way, and never lets a label shrink below its text", () => {
    const { container } = render(
      <ThresholdTrack {...base} warn={{ percent: 90, label: "Warn 90%" }} pause={pause} />,
    );

    const [labels] = slots(container, "threshold-labels");
    const [warnLabel] = slots(container, "threshold-label");
    expect(labels).toHaveClass("gap-2", "min-w-max", "whitespace-nowrap");
    expect(warnLabel).toHaveClass("shrink", "min-w-max");
  });

  it("draws nothing for a threshold that is switched off", () => {
    const { container } = render(<ThresholdTrack {...base} warn={warn} />);

    expect(slots(container, "threshold-marker")).toHaveLength(1);
    expect(slots(container, "threshold-label").map((label) => label.textContent)).toEqual([
      "Warn 80%",
    ]);
    expect(slots(container, "threshold-labels")[0]?.style.width).toBe("80%");
  });

  it("draws only the meter and its end labels when there are no thresholds", () => {
    const { container } = render(<ThresholdTrack {...base} />);

    expect(slots(container, "threshold-marker")).toHaveLength(0);
    expect(slots(container, "threshold-labels")).toHaveLength(0);
    expect(screen.getByText("$0")).toBeInTheDocument();
    expect(screen.getByText("$10,000 · Hard stop off")).toBeInTheDocument();
  });

  it("keeps thresholds at 0 and 100 inside the track", () => {
    const { container } = render(
      <ThresholdTrack
        {...base}
        warn={{ percent: 0, label: "Warn 0%" }}
        pause={{ percent: 100, label: "Pause 100%" }}
      />,
    );

    expect(slots(container, "threshold-marker").map((marker) => marker.style.left)).toEqual([
      "min(0%, 100% - 1px)",
      "min(100%, 100% - 1px)",
    ]);
    expect(slots(container, "threshold-labels")[0]?.style.width).toBe("100%");
  });

  it("handles two thresholds at the same place, including 0", () => {
    const { container } = render(
      <ThresholdTrack
        {...base}
        warn={{ percent: 0, label: "Warn 0%" }}
        pause={{ percent: 0, label: "Pause 0%" }}
      />,
    );

    expect(slots(container, "threshold-marker")).toHaveLength(2);
    expect(slots(container, "threshold-label")[0]?.style.flexBasis).toBe("0%");
  });

  it("clamps a threshold outside 0 to 100", () => {
    const { container } = render(
      <ThresholdTrack {...base} pause={{ percent: 140, label: "Pause 140%" }} />,
    );

    expect(slots(container, "threshold-marker")[0]?.style.left).toBe("min(100%, 100% - 1px)");
  });

  it("hides every visible label and line from screen readers", () => {
    const { container } = render(<ThresholdTrack {...base} warn={warn} pause={pause} />);

    expect(slots(container, "threshold-labels")[0]).toHaveAttribute("aria-hidden", "true");
    for (const marker of slots(container, "threshold-marker")) {
      expect(marker).toHaveAttribute("aria-hidden", "true");
    }
    expect(screen.getByText("$0")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("$10,000 · Hard stop off")).toHaveAttribute("aria-hidden", "true");
  });

  it("shows labels in capitals without changing the text given", () => {
    render(<ThresholdTrack {...base} warn={warn} />);

    expect(screen.getByText("Warn 80%").parentElement).toHaveClass("uppercase");
    expect(screen.getByText("$0")).toHaveClass("uppercase");
  });

  it("passes a class to the track", () => {
    const { container } = render(<ThresholdTrack {...base} className="mt-6" />);

    expect(slots(container, "threshold-track")[0]).toHaveClass("mt-6", "h-18");
  });
});
