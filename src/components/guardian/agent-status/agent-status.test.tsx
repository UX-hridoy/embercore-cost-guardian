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

  describe("with an announcement", () => {
    it("announces only the announcement, not the visible label", () => {
      const { container } = render(
        <AgentStatus tone="live" label="Checked 40 s ago" announcement="Guardian is watching" />,
      );

      const status = screen.getByRole("status");
      expect(status).toHaveTextContent("Guardian is watching");
      expect(status).not.toHaveTextContent("Checked 40 s ago");
      expect(status).toHaveClass("sr-only");
      expect(screen.getAllByRole("status")).toHaveLength(1);

      const root = container.querySelector("[data-slot=agent-status]");
      expect(root).not.toHaveAttribute("role");
      expect(root).toHaveAttribute("data-tone", "live");
      expect(root).toHaveClass("relative");
    });

    it("still shows the precise label, hidden from screen readers", () => {
      render(
        <AgentStatus tone="live" label="Checked 40 s ago" announcement="Guardian is watching" />,
      );

      const label = screen.getByText("Checked 40 s ago");
      expect(label).toBeVisible();
      expect(label).toHaveAttribute("aria-hidden", "true");
    });

    it("keeps the live region quiet while only the label changes", () => {
      const { rerender } = render(
        <AgentStatus tone="live" label="Checked 40 s ago" announcement="Guardian is watching" />,
      );
      const status = screen.getByRole("status");

      rerender(
        <AgentStatus tone="live" label="Checked 50 s ago" announcement="Guardian is watching" />,
      );

      expect(screen.getByText("Checked 50 s ago")).toBeInTheDocument();
      expect(screen.getByRole("status")).toBe(status);
      expect(status).toHaveTextContent("Guardian is watching");
    });

    it("changes what is heard when the announcement changes with the state", () => {
      const { rerender } = render(
        <AgentStatus tone="live" label="Checked 40 s ago" announcement="Guardian is watching" />,
      );

      rerender(
        <AgentStatus
          tone="stale"
          label="Data is 12 min old"
          announcement="Guardian data is stale"
        />,
      );

      expect(screen.getByRole("status")).toHaveTextContent("Guardian data is stale");
    });
  });

  it("without an announcement, the label is not hidden and there is one status region", () => {
    render(<AgentStatus tone="live" label="Checked 40 s ago" />);

    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(screen.getByText("Checked 40 s ago")).not.toHaveAttribute("aria-hidden");
  });
});
