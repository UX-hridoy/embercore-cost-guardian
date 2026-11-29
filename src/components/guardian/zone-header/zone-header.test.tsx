import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ZoneHeader, ZoneHeaderLink } from "./zone-header";

describe("ZoneHeader", () => {
  it("renders the title as a second-level heading by default", () => {
    render(<ZoneHeader title="Idle Watchdog" tag="Now" />);

    expect(screen.getByRole("heading", { level: 2, name: "Idle Watchdog" })).toBeInTheDocument();
  });

  it.each([2, 3, 4, 5, 6] as const)("renders the title as a level %i heading", (level) => {
    render(<ZoneHeader title="Idle Watchdog" level={level} />);

    const heading = screen.getByRole("heading", { level, name: "Idle Watchdog" });
    expect(heading).toHaveClass("text-title-md", "text-foreground");
  });

  it("shows the tag beside the heading, not inside it", () => {
    render(<ZoneHeader title="Spend Guardrails" tag="Future" />);

    expect(screen.getByText("Future")).toBeInTheDocument();
    expect(screen.getByRole("heading")).toHaveTextContent(/^Spend Guardrails$/);
  });

  it("has no tag unless one is given", () => {
    const { container } = render(<ZoneHeader title="Idle Watchdog" />);

    expect(container.querySelector("[data-slot=zone-header-tag]")).toBeNull();
  });

  it("places what it is given after the title", () => {
    render(
      <ZoneHeader title="Idle Watchdog" tag="Now">
        <ZoneHeaderLink href="/instances">All instances</ZoneHeaderLink>
      </ZoneHeader>,
    );

    const heading = screen.getByRole("heading");
    const link = screen.getByRole("link", { name: "All instances" });
    expect(heading.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("passes a class to the row", () => {
    const { container } = render(<ZoneHeader title="Idle Watchdog" className="mb-4" />);

    expect(container.querySelector("[data-slot=zone-header]")).toHaveClass("mb-4");
  });
});

describe("ZoneHeaderLink", () => {
  it("is a real link to its address", () => {
    render(<ZoneHeaderLink href="/instances">All instances</ZoneHeaderLink>);

    const link = screen.getByRole("link", { name: "All instances" });
    expect(link.tagName).toBe("A");
    expect(link).toHaveAttribute("href", "/instances");
  });

  it("can be reached with the Tab key", async () => {
    const user = userEvent.setup();
    render(<ZoneHeaderLink href="/instances">All instances</ZoneHeaderLink>);

    await user.tab();

    expect(screen.getByRole("link", { name: "All instances" })).toHaveFocus();
  });

  it("has a hover state and a visible keyboard focus ring", () => {
    render(<ZoneHeaderLink href="/instances">All instances</ZoneHeaderLink>);

    expect(screen.getByRole("link")).toHaveClass(
      "hover:text-foreground",
      "focus-visible:ring-focus",
      "focus-visible:ring-ring/55",
    );
  });

  it("puts its look on a child element when asked", () => {
    render(
      <ZoneHeaderLink asChild>
        <a href="/guardrails" data-testid="own-link">
          Edit guardrails
        </a>
      </ZoneHeaderLink>,
    );

    const link = screen.getByRole("link", { name: "Edit guardrails" });
    expect(link).toHaveAttribute("data-testid", "own-link");
    expect(link).toHaveAttribute("data-slot", "zone-header-link");
    expect(link).toHaveClass("text-caption", "text-muted-foreground");
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });
});
