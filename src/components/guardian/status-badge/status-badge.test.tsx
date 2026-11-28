import { render } from "@testing-library/react";

import { StatusBadge } from "./status-badge";

/** The one badge on the page. It has no role or text to find it by. */
function badge(container: HTMLElement): HTMLElement {
  const element = container.querySelector<HTMLElement>("[data-slot=status-badge]");
  if (!element) throw new Error("No status badge was rendered");
  return element;
}

describe("StatusBadge", () => {
  it.each([
    ["waste", "lucide-flame", "text-money-wasted"],
    ["budget", "lucide-wallet", "text-data-secondary"],
    ["progress", "lucide-loader-circle", "text-data-secondary"],
    ["done", "lucide-check", "text-status-success"],
    ["failed", "lucide-triangle-alert", "text-status-danger"],
    ["cancelled", "lucide-minus", "text-status-warning"],
    ["undo", "lucide-rotate-ccw", "text-data-secondary"],
    ["info", "lucide-shield-check", "text-data-secondary"],
  ] as const)("draws the %s tone with its own icon and color", (tone, iconClass, colorClass) => {
    const { container } = render(<StatusBadge tone={tone} />);

    expect(badge(container)).toHaveAttribute("data-tone", tone);
    expect(badge(container)).toHaveClass(colorClass);
    expect(badge(container).querySelector("svg")).toHaveClass(iconClass);
  });

  it("is decoration: hidden from screen readers, with no text and no Tab stop", () => {
    const { container } = render(<StatusBadge tone="waste" />);

    expect(badge(container)).toHaveAttribute("aria-hidden", "true");
    expect(badge(container)).toHaveTextContent("");
    expect(badge(container)).not.toHaveAttribute("tabindex");
  });

  it("turns the progress icon only when motion is allowed", () => {
    const { container } = render(<StatusBadge tone="progress" />);

    expect(badge(container).querySelector("svg")).toHaveClass(
      "animate-spin",
      "motion-reduce:animate-none",
    );
  });

  it("keeps every other icon still", () => {
    const { container } = render(<StatusBadge tone="done" />);

    expect(badge(container).querySelector("svg")).not.toHaveClass("animate-spin");
  });

  it("lets a caller add a class name", () => {
    const { container } = render(<StatusBadge tone="info" className="mt-1" />);

    expect(badge(container)).toHaveClass("mt-1");
  });
});
