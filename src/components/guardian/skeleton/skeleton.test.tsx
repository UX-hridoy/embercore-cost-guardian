import { render } from "@testing-library/react";

import { Skeleton } from "./skeleton";

/** The one skeleton on the page. It has no role or text to find it by. */
function skeleton(container: HTMLElement): HTMLElement {
  const element = container.querySelector<HTMLElement>("[data-slot=skeleton]");
  if (!element) throw new Error("No skeleton was rendered");
  return element;
}

describe("Skeleton", () => {
  it("is a line unless told otherwise", () => {
    const { container } = render(<Skeleton />);

    expect(skeleton(container)).toHaveAttribute("data-shape", "line");
    expect(skeleton(container)).toHaveClass("h-3", "w-40", "rounded-skeleton");
  });

  it.each([
    ["block", ["h-11", "w-40", "rounded-sm"]],
    ["circle", ["size-9", "rounded-full"]],
  ] as const)("draws the %s shape", (shape, classNames) => {
    const { container } = render(<Skeleton shape={shape} />);

    expect(skeleton(container)).toHaveAttribute("data-shape", shape);
    expect(skeleton(container)).toHaveClass(...classNames);
  });

  it("is hidden from screen readers and holds no text", () => {
    const { container } = render(<Skeleton />);

    expect(skeleton(container)).toHaveAttribute("aria-hidden", "true");
    expect(skeleton(container)).toBeEmptyDOMElement();
  });

  it("shimmers only when motion is allowed, and keeps the wait when it is not", () => {
    const { container } = render(<Skeleton />);

    expect(skeleton(container)).toHaveClass(
      "animate-skeleton",
      "motion-safe:overlay-shimmer",
      "motion-reduce:animate-skeleton-still",
    );
  });

  it("takes the size of what it stands in for", () => {
    const { container } = render(<Skeleton shape="block" className="h-9 w-32" />);

    expect(skeleton(container)).toHaveClass("h-9", "w-32");
    expect(skeleton(container)).not.toHaveClass("h-11", "w-40");
  });
});
