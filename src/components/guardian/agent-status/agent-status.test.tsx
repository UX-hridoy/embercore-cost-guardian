import { render, screen } from "@testing-library/react";

import { AgentStatus } from "./agent-status";

/** The colored dot of the one status on the page. */
function dot(): HTMLElement {
  const element = screen
    .getByRole("status")
    .querySelector<HTMLElement>("[data-slot=agent-status-dot]");
  if (!element) throw new Error("The status has no dot");
  return element;
}

describe("AgentStatus", () => {
  it("is a status region that reads its label", () => {
    render(<AgentStatus tone="live" label="Checked 40 s ago" />);

    expect(screen.getByRole("status")).toHaveTextContent("Checked 40 s ago");
  });

  it.each([
    ["live", "Checked 40 s ago", "bg-status-success"],
    ["stale", "Data is 12 min old", "bg-status-warning"],
    ["paused", "Guardian is paused", "bg-muted-foreground"],
    ["offline", "Not connected", "bg-status-danger"],
  ] as const)("colors the dot for the %s tone", (tone, label, className) => {
    render(<AgentStatus tone={tone} label={label} />);

    expect(screen.getByRole("status")).toHaveAttribute("data-tone", tone);
    expect(screen.getByRole("status")).toHaveTextContent(label);
    expect(dot()).toHaveClass(className);
  });

  it("hides the dot from screen readers, so the words carry the meaning", () => {
    render(<AgentStatus tone="offline" label="Not connected" />);

    expect(dot()).toHaveAttribute("aria-hidden", "true");
    expect(dot()).toBeEmptyDOMElement();
  });

  it("cannot be focused: it is information, not a control", () => {
    render(<AgentStatus tone="live" label="Checked 40 s ago" />);

    expect(screen.getByRole("status")).not.toHaveAttribute("tabindex");
  });

  it("lets a caller add a class name", () => {
    render(<AgentStatus tone="live" label="Checked 40 s ago" className="ml-auto" />);

    expect(screen.getByRole("status")).toHaveClass("ml-auto");
  });
});
