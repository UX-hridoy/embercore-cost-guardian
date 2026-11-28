import { render, screen } from "@testing-library/react";

import { Callout } from "./callout";

function callout(): HTMLElement {
  const element = document.querySelector<HTMLElement>("[data-slot=callout]");
  if (!element) throw new Error("No callout was rendered");
  return element;
}

describe("Callout", () => {
  it("renders the label and the message", () => {
    render(<Callout tone="warning" label="Check first" message="Ask Maya before you stop it." />);

    expect(screen.getByText("Check first")).toBeInTheDocument();
    expect(screen.getByText("Ask Maya before you stop it.")).toBeInTheDocument();
  });

  it("puts the label before the message, so it is read first", () => {
    render(<Callout tone="info" label="Forecast" message="Lasts the month." />);

    expect(callout()).toHaveTextContent(/^Forecast\s*Lasts the month\.$/);
  });

  it.each([
    ["warning", "fade-from-status-warning", "text-status-warning"],
    ["danger", "fade-from-status-danger", "text-status-danger"],
    ["info", "fade-from-data-primary", "text-data-secondary"],
  ] as const)("builds the %s tone from its token", (tone, fadeClass, labelClass) => {
    render(<Callout tone={tone} label="Label" message="Message" />);

    expect(callout()).toHaveAttribute("data-tone", tone);
    expect(callout()).toHaveClass("fade-fill", "fade-outline", fadeClass);
    expect(screen.getByText("Label")).toHaveClass(labelClass);
    expect(screen.getByText("Message")).toHaveClass("text-foreground");
  });

  it("is an alert when the tone is danger", () => {
    render(<Callout tone="danger" label="Error" message="The stop request timed out." />);

    expect(screen.getByRole("alert")).toHaveTextContent("Error");
    expect(screen.getByRole("alert")).toHaveTextContent("The stop request timed out.");
  });

  it.each(["warning", "info"] as const)("is ordinary text when the tone is %s", (tone) => {
    render(<Callout tone={tone} label="Label" message="Message" />);

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(callout()).not.toHaveAttribute("role");
  });

  it("shows the message as text, never as HTML", () => {
    render(<Callout tone="info" label="Label" message="<b>bold</b>" />);

    expect(screen.getByText("<b>bold</b>")).toBeInTheDocument();
    expect(callout().querySelector("b")).toBeNull();
  });

  it("passes a class to the box", () => {
    render(<Callout tone="info" label="Label" message="Message" className="mt-4" />);

    expect(callout()).toHaveClass("mt-4");
  });
});
