import { render, screen } from "@testing-library/react";
import { Gauge } from "lucide-react";

import { Badge } from "./badge";
import { Icon } from "./icon";

describe("Badge", () => {
  it("renders its text", () => {
    render(<Badge>Needs you</Badge>);

    expect(screen.getByText("Needs you")).toBeInTheDocument();
  });

  it("uses the filled variant unless told otherwise", () => {
    render(<Badge>Needs you</Badge>);

    expect(screen.getByText("Needs you")).toHaveAttribute("data-variant", "default");
  });

  it.each(["secondary", "outline", "destructive"] as const)("applies the %s variant", (variant) => {
    render(<Badge variant={variant}>Label</Badge>);

    expect(screen.getByText("Label")).toHaveAttribute("data-variant", variant);
  });

  it("is plain text to assistive technology: no role, not focusable", () => {
    render(<Badge>Idle</Badge>);

    const badge = screen.getByText("Idle");
    expect(badge.tagName).toBe("SPAN");
    expect(badge).not.toHaveAttribute("role");
    expect(badge).not.toHaveAttribute("tabindex");
  });

  it("hides a decorative icon from screen readers and keeps the text", () => {
    const { container } = render(
      <Badge variant="outline">
        <Icon icon={Gauge} />
        Idle
      </Badge>,
    );

    expect(screen.getByText("Idle")).toBeInTheDocument();
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("puts the badge look on a link when asChild is set", () => {
    render(
      <Badge asChild variant="outline">
        <a href="/findings">Forecast</a>
      </Badge>,
    );

    const link = screen.getByRole("link", { name: "Forecast" });
    expect(link).toHaveAttribute("href", "/findings");
    expect(link).toHaveAttribute("data-variant", "outline");
  });

  it("lets a caller add a class name", () => {
    render(<Badge className="ml-2">Idle</Badge>);

    expect(screen.getByText("Idle")).toHaveClass("ml-2");
  });
});
