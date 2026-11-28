import { render, screen } from "@testing-library/react";

import { ChartTooltip } from "./chart-tooltip";

function slot(name: string): Element | null {
  return document.querySelector(`[data-slot=chart-tooltip-${name}]`);
}

describe("ChartTooltip", () => {
  it("shows when, the value and the detail", () => {
    render(<ChartTooltip when="Thu 20 Nov" value="$748.80" detail="2.2× the daily pace" />);

    expect(slot("when")).toHaveTextContent("Thu 20 Nov");
    expect(slot("value")).toHaveTextContent("$748.80");
    expect(slot("detail")).toHaveTextContent("2.2× the daily pace");
  });

  it("leaves the detail line out when there is none", () => {
    render(<ChartTooltip when="Sun 14:00" value="No reading" />);

    expect(slot("detail")).toBeNull();
  });

  it("is the dark popover surface, not the kit's indigo tooltip", () => {
    render(<ChartTooltip when="Thu 20 Nov" value="$748.80" data-testid="tip" />);

    const tooltip = screen.getByTestId("tip");
    expect(tooltip).toHaveClass("bg-popover", "border-border", "rounded-md", "shadow-md");
    expect(tooltip).not.toHaveClass("bg-primary");
  });

  it("uses the axis, title and caption text styles", () => {
    render(<ChartTooltip when="Thu 20 Nov" value="$748.80" detail="2.2× the daily pace" />);

    expect(slot("when")).toHaveClass("text-axis", "text-muted-foreground", "uppercase");
    expect(slot("value")).toHaveClass("text-title-md", "text-popover-foreground");
    expect(slot("detail")).toHaveClass("text-caption", "text-muted-foreground");
  });

  it("never takes the pointer from the chart under it", () => {
    render(<ChartTooltip when="Thu 20 Nov" value="$748.80" data-testid="tip" />);

    expect(screen.getByTestId("tip")).toHaveClass("pointer-events-none");
  });

  it("takes its position from the chart", () => {
    render(
      <ChartTooltip
        when="Thu 20 Nov"
        value="$748.80"
        data-testid="tip"
        className="absolute"
        style={{ left: 341, top: 11 }}
      />,
    );

    const tooltip = screen.getByTestId("tip");
    expect(tooltip).toHaveClass("absolute");
    expect(tooltip).toHaveStyle({ left: "341px", top: "11px" });
  });

  it("keeps each line on one line", () => {
    render(<ChartTooltip when="Thu 20 Nov" value="$748.80" data-testid="tip" />);

    expect(screen.getByTestId("tip")).toHaveClass("whitespace-nowrap", "w-max");
  });
});
