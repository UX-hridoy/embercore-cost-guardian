import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CircleAlert, Clock, Pause } from "lucide-react";

import { PageBanner } from "./page-banner";

function banner(container: HTMLElement): HTMLElement {
  const element = container.querySelector<HTMLElement>("[data-slot=page-banner]");
  if (!element) throw new Error("No banner was rendered");
  return element;
}

const stale = {
  tone: "warning",
  icon: Clock,
  message: "Data is 12 minutes old. Guardian won’t act until it is fresh.",
} as const;

describe("PageBanner", () => {
  it("renders the message in the main text color", () => {
    render(<PageBanner {...stale} />);

    expect(screen.getByText(stale.message)).toHaveClass("text-foreground", "text-sm");
  });

  it("draws the fading fill and outline, with the Figma padding plus 1px", () => {
    const { container } = render(<PageBanner {...stale} />);

    expect(banner(container)).toHaveClass(
      "fade-fill-strong",
      "fade-outline",
      "rounded-lg",
      "py-2.75",
      "pr-2.75",
      "pl-4.25",
    );
  });

  it.each([
    ["warning", "fade-from-status-warning", "text-status-warning"],
    ["info", "fade-from-data-primary", "text-data-secondary"],
    ["danger", "fade-from-status-danger", "text-status-danger"],
  ] as const)("colors the %s tone from its token", (tone, fade, iconColor) => {
    const { container } = render(<PageBanner {...stale} tone={tone} />);

    expect(banner(container)).toHaveAttribute("data-tone", tone);
    expect(banner(container)).toHaveClass(fade);
    expect(container.querySelector("svg")).toHaveClass(iconColor);
  });

  it("draws the icon it is given and hides it from screen readers", () => {
    const { container } = render(<PageBanner {...stale} tone="info" icon={Pause} />);

    const icon = container.querySelector("svg");
    expect(icon).toHaveClass("lucide-pause");
    expect(icon).toHaveAttribute("aria-hidden", "true");
  });

  it("is announced politely by default", () => {
    render(<PageBanner {...stale} />);

    expect(screen.getByRole("status")).toHaveTextContent(stale.message);
  });

  it("is an alert by default when the tone is danger", () => {
    render(
      <PageBanner
        tone="danger"
        icon={CircleAlert}
        message="Over budget by $12. Nothing was stopped."
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Over budget by $12.");
  });

  it("lets the caller choose how it is announced", () => {
    const { container, rerender } = render(<PageBanner {...stale} announce="assertive" />);
    expect(banner(container)).toHaveAttribute("role", "alert");

    rerender(<PageBanner {...stale} tone="danger" announce="polite" />);
    expect(banner(container)).toHaveAttribute("role", "status");

    rerender(<PageBanner {...stale} announce="off" />);
    expect(banner(container)).not.toHaveAttribute("role");
  });

  it("has no button unless an action is given", () => {
    render(<PageBanner {...stale} />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("shows the action as the small primary button and runs it", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<PageBanner {...stale} action={{ label: "Refresh", onClick }} />);

    const button = screen.getByRole("button", { name: "Refresh" });
    expect(button).toHaveAttribute("data-variant", "default");
    expect(button).toHaveAttribute("data-size", "sm");

    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("reaches the action with Tab and runs it with Enter", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<PageBanner {...stale} action={{ label: "Refresh", onClick }} />);

    await user.tab();
    expect(screen.getByRole("button", { name: "Refresh" })).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("blocks the action while it is loading", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<PageBanner {...stale} action={{ label: "Refreshing", onClick, loading: true }} />);

    const button = screen.getByRole("button", { name: "Refreshing" });
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).toHaveAttribute("aria-busy", "true");

    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("accepts a class from the caller", () => {
    const { container } = render(<PageBanner {...stale} className="mt-6" />);

    expect(banner(container)).toHaveClass("mt-6", "fade-outline");
  });
});
