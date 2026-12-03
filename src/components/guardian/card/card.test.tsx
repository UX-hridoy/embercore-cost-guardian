import { render, screen } from "@testing-library/react";

import { Card } from "./card";

describe("Card", () => {
  it("renders its content on the card surface by default", () => {
    render(<Card>Budget</Card>);

    const card = screen.getByText("Budget");
    expect(card.tagName).toBe("DIV");
    expect(card).toHaveAttribute("data-slot", "card");
    expect(card).toHaveAttribute("data-surface", "card");
    expect(card).toHaveClass("bg-card", "border-border");
    expect(card).not.toHaveClass("overlay-surface-glow");
  });

  it("has the outline, the 16px corners and the card shadow, and clips its content", () => {
    render(<Card>Budget</Card>);

    expect(screen.getByText("Budget")).toHaveClass(
      "border",
      "rounded-xl",
      "shadow-card",
      "overflow-hidden",
    );
  });

  it("draws the sunken surface with its own fill, outline and glow", () => {
    render(<Card surface="sunken">Wasted right now</Card>);

    const card = screen.getByText("Wasted right now");
    expect(card).toHaveAttribute("data-surface", "sunken");
    expect(card).toHaveClass("bg-surface-sunken", "border-border-subtle", "overlay-sunken-glow");
    expect(card).not.toHaveClass("bg-card", "border-border", "overlay-surface-glow");
  });

  it("adds no padding of its own, and takes padding from a class", () => {
    render(<Card className="p-6">Budget</Card>);

    const card = screen.getByText("Budget");
    expect(card).toHaveClass("p-6");
    expect(card.className).not.toMatch(/(^|\s)p[xytrbl]?-(?!6)/);
  });

  it("puts its look on the child element with asChild", () => {
    render(
      <Card asChild className="p-6">
        <section aria-label="Spend Guardrails">Body</section>
      </Card>,
    );

    const region = screen.getByRole("region", { name: "Spend Guardrails" });
    expect(region.tagName).toBe("SECTION");
    expect(region).toHaveAttribute("data-slot", "card");
    expect(region).toHaveClass("bg-card", "rounded-xl", "p-6");
  });

  it("passes other attributes to the element", () => {
    render(<Card id="budget-card">Budget</Card>);

    expect(screen.getByText("Budget")).toHaveAttribute("id", "budget-card");
  });
});
