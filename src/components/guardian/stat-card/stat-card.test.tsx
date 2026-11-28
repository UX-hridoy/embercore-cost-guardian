import { render, screen } from "@testing-library/react";
import { Flame, Wallet } from "lucide-react";

import { StatCard } from "./stat-card";

function slot(container: HTMLElement, name: string): HTMLElement {
  const element = container.querySelector<HTMLElement>(`[data-slot=${name}]`);
  if (!element) throw new Error(`The card has no ${name}`);
  return element;
}

const budget = {
  icon: Wallet,
  value: "$8,240.00",
  unit: "of $10,000",
  caption: "Budget used · 82%",
  note: "runs out Wed PM",
  meter: { value: 82, label: "Budget used", valueText: "82% of budget used" },
};

describe("StatCard", () => {
  it("renders the figure, the unit, the caption and the note as given", () => {
    render(<StatCard {...budget} />);

    expect(screen.getByText("$8,240.00")).toHaveClass("text-figure-lg");
    expect(screen.getByText("of $10,000")).toHaveClass("text-caption", "text-muted-foreground");
    expect(screen.getByText("Budget used · 82%")).toHaveClass("text-caption");
    expect(screen.getByText("runs out Wed PM")).toHaveClass("text-metric-sm");
  });

  it("is a Card on the sunken surface", () => {
    const { container } = render(<StatCard {...budget} />);

    const card = slot(container, "stat-card");
    expect(card).toHaveAttribute("data-surface", "sunken");
    expect(card).toHaveClass("bg-surface-sunken", "rounded-xl", "shadow-card", "p-4");
  });

  it("draws the neutral tone in the main text color with an indigo meter", () => {
    const { container } = render(<StatCard {...budget} />);

    expect(slot(container, "stat-card")).toHaveAttribute("data-tone", "neutral");
    expect(slot(container, "stat-card-value")).toHaveClass("text-foreground");
    expect(slot(container, "stat-card-icon")).toHaveClass("text-foreground");
    expect(screen.getByRole("meter")).toHaveAttribute("data-tone", "brand");
  });

  it("draws the wasted tone in ember: figure, icon and meter", () => {
    const { container } = render(
      <StatCard
        tone="wasted"
        icon={Flame}
        value="$214.20"
        caption="Wasted right now · 3 idle GPUs"
        meter={{ value: 30, label: "Idle GPUs" }}
      />,
    );

    expect(slot(container, "stat-card")).toHaveAttribute("data-tone", "wasted");
    expect(slot(container, "stat-card-value")).toHaveClass("text-money-wasted");
    expect(slot(container, "stat-card-icon")).toHaveClass("text-money-wasted");
    expect(screen.getByRole("meter")).toHaveAttribute("data-tone", "wasted");
    expect(screen.getByText("Wasted right now · 3 idle GPUs")).toBeInTheDocument();
  });

  it("lets the meter take its own tone", () => {
    render(<StatCard {...budget} meter={{ value: 96, label: "Budget used", tone: "warning" }} />);

    expect(screen.getByRole("meter")).toHaveAttribute("data-tone", "warning");
  });

  it("names the meter and reads its value in words", () => {
    render(<StatCard {...budget} />);

    const meter = screen.getByRole("meter", { name: "Budget used" });
    expect(meter).toHaveAttribute("aria-valuenow", "82");
    expect(meter).toHaveAttribute("aria-valuetext", "82% of budget used");
  });

  it("hides the icon and the texture from screen readers", () => {
    const { container } = render(<StatCard {...budget} />);

    expect(slot(container, "stat-card-icon")).toHaveAttribute("aria-hidden", "true");
    expect(slot(container, "stat-card-texture")).toHaveAttribute("aria-hidden", "true");
    expect(slot(container, "stat-card-texture")).toHaveClass(
      "pixel-texture",
      "pointer-events-none",
    );
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("leaves out the unit, the note and the meter when they are not given", () => {
    const { container } = render(
      <StatCard icon={Wallet} value="No budget yet" caption="Set a monthly limit in Guardrails" />,
    );

    expect(container.querySelector("[data-slot=stat-card-unit]")).toBeNull();
    expect(container.querySelector("[data-slot=stat-card-note]")).toBeNull();
    expect(screen.queryByRole("meter")).not.toBeInTheDocument();
  });

  it("shows the figure exactly as given, without formatting it", () => {
    render(<StatCard icon={Wallet} value="$1,284,930" caption="Budget used" />);

    expect(screen.getByText("$1,284,930")).toBeInTheDocument();
  });

  it("passes a class to the card", () => {
    const { container } = render(<StatCard {...budget} className="col-span-2" />);

    expect(slot(container, "stat-card")).toHaveClass("col-span-2");
  });
});
