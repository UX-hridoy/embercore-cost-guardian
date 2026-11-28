import { render, screen, within } from "@testing-library/react";

import { MetricStrip } from "./metric-strip";

function slot(container: HTMLElement, name: string): HTMLElement {
  const element = container.querySelector<HTMLElement>(`[data-slot=${name}]`);
  if (!element) throw new Error(`The strip has no ${name}`);
  return element;
}

const idle = [
  { label: "Wasted so far", value: "$214.20", tone: "wasted" },
  { label: "Max saving / day", value: "$214.88" },
  { label: "Confidence", value: "High", suffix: "· 5 of 5 signals" },
] as const;

describe("MetricStrip", () => {
  it("renders every figure with its label, in order", () => {
    render(<MetricStrip metrics={idle} />);

    expect(screen.getAllByRole("term").map((term) => term.textContent)).toEqual([
      "Wasted so far",
      "Max saving / day",
      "Confidence",
    ]);
    expect(screen.getAllByRole("definition").map((value) => value.textContent)).toEqual([
      "$214.20",
      "$214.88",
      "High· 5 of 5 signals",
    ]);
  });

  it("draws each figure as a Metric and passes its tone and suffix on", () => {
    const { container } = render(<MetricStrip metrics={idle} />);

    const metrics = container.querySelectorAll("[data-slot=metric]");
    expect(metrics).toHaveLength(3);
    expect(metrics[0]).toHaveAttribute("data-tone", "wasted");
    expect(metrics[1]).toHaveAttribute("data-tone", "neutral");
    expect(screen.getByText("$214.20")).toHaveClass("text-money-wasted");
    expect(screen.getByText("· 5 of 5 signals")).toHaveClass("text-caption");
  });

  it("is the sunken well: sunken fill, soft outline, 16px corners, 16 and 20px of padding", () => {
    const { container } = render(<MetricStrip metrics={idle} />);

    expect(slot(container, "metric-strip")).toHaveClass(
      "bg-surface-sunken",
      "border-border-subtle",
      "border",
      "rounded-xl",
      "overflow-hidden",
      "px-5",
      "py-4",
    );
  });

  it("lays the dot texture with the strip's glow over the well, hidden from screen readers", () => {
    const { container } = render(<MetricStrip metrics={idle} />);

    const texture = slot(container, "metric-strip-texture");
    expect(texture).toHaveClass("pixel-texture", "pixel-texture-strip", "-inset-px");
    expect(texture).toHaveAttribute("aria-hidden", "true");
  });

  it("is one description list, with each figure an entry in it", () => {
    const { container } = render(<MetricStrip metrics={idle} />);

    const lists = container.querySelectorAll("dl");
    expect(lists).toHaveLength(1);
    for (const entry of lists[0]?.children ?? []) {
      expect(entry.tagName).toBe("DIV");
      expect(entry.querySelector(":scope > dt")).not.toBeNull();
      expect(entry.querySelector(":scope > dd")).not.toBeNull();
    }
  });

  it("gives every figure an equal share with a line and 20px on its left", () => {
    const { container } = render(<MetricStrip metrics={idle} />);

    const items = container.querySelectorAll("[data-slot=metric-strip-row] > [data-slot=metric]");
    expect(items).toHaveLength(3);
    for (const item of items) {
      expect(item).toHaveClass("flex-1", "border-l", "border-border-subtle", "ml-5", "pl-5");
    }
  });

  it("wraps onto a second row and hides the line before the first figure of a row", () => {
    const { container } = render(<MetricStrip metrics={idle} />);

    const row = slot(container, "metric-strip-row");
    expect(row).toHaveClass("flex-wrap", "gap-y-4", "-ml-10.25");
    expect(row.parentElement).toHaveClass("overflow-hidden");
  });

  it("has no role of its own without a label", () => {
    const { container } = render(<MetricStrip metrics={idle} />);

    expect(slot(container, "metric-strip")).not.toHaveAttribute("role");
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
  });

  it("is a named group when it has a label", () => {
    render(<MetricStrip metrics={idle} label="Finding summary" />);

    const group = screen.getByRole("group", { name: "Finding summary" });
    expect(within(group).getAllByRole("term")).toHaveLength(3);
  });

  it("renders an empty well for an empty list", () => {
    const { container } = render(<MetricStrip metrics={[]} />);

    expect(container.querySelectorAll("[data-slot=metric]")).toHaveLength(0);
    expect(slot(container, "metric-strip")).toBeInTheDocument();
  });

  it("accepts a class from the caller", () => {
    const { container } = render(<MetricStrip metrics={idle} className="mt-6" />);

    expect(slot(container, "metric-strip")).toHaveClass("mt-6", "bg-surface-sunken");
  });
});
