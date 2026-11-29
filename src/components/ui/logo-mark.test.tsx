import { render } from "@testing-library/react";

import { LogoMark } from "./logo-mark";

function mark(container: HTMLElement): SVGSVGElement {
  const svg = container.querySelector<SVGSVGElement>("svg[data-slot=logo-mark]");
  if (!svg) throw new Error("No logo mark rendered");
  return svg;
}

describe("LogoMark", () => {
  it("draws the ring and the core on the Figma 20 × 20 grid", () => {
    const { container } = render(<LogoMark />);

    const svg = mark(container);
    expect(svg).toHaveAttribute("viewBox", "0 0 20 20");
    const [ring, core] = svg.querySelectorAll("circle");
    expect(ring).toHaveAttribute("r", "6.65");
    expect(ring).toHaveAttribute("stroke-width", "1.7");
    expect(core).toHaveAttribute("r", "2.6");
  });

  it("colors both parts with tokens", () => {
    const { container } = render(<LogoMark />);

    const [ring, core] = mark(container).querySelectorAll("circle");
    expect(ring).toHaveClass("stroke-sidebar-foreground");
    expect(core).toHaveClass("fill-money-wasted");
  });

  it("is hidden from screen readers and cannot take focus", () => {
    const { container } = render(<LogoMark />);

    expect(mark(container)).toHaveAttribute("aria-hidden", "true");
    expect(mark(container)).toHaveAttribute("focusable", "false");
  });

  it("is 20px by default and sized by a class", () => {
    const { container, rerender } = render(<LogoMark />);
    expect(mark(container)).toHaveClass("size-5");

    rerender(<LogoMark className="size-8" />);
    expect(mark(container)).toHaveClass("size-8");
    expect(mark(container)).not.toHaveClass("size-5");
  });
});
