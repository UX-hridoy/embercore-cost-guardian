import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SearchX } from "lucide-react";

import { StateMessage } from "./state-message";

function slot(container: HTMLElement, name: string): HTMLElement {
  const element = container.querySelector<HTMLElement>(`[data-slot=${name}]`);
  if (!element) throw new Error(`The message has no ${name}`);
  return element;
}

const allClear = {
  title: "Nothing needs you",
  detail: "Guardian checked 12 GPUs 40 s ago.",
};

const loadError = {
  tone: "danger",
  title: "Couldn’t load Cost Guardian",
  detail: "No numbers are shown, because they could be out of date.",
} as const;

describe("StateMessage", () => {
  it("renders the title and the detail line", () => {
    render(<StateMessage {...allClear} />);

    expect(screen.getByText("Nothing needs you")).toHaveClass("text-title-md", "text-foreground");
    expect(screen.getByText("Guardian checked 12 GPUs 40 s ago.")).toHaveClass(
      "text-muted-foreground",
      "text-sm",
    );
  });

  it("makes the title a third-level heading by default", () => {
    render(<StateMessage {...allClear} />);

    expect(screen.getByRole("heading", { level: 3, name: "Nothing needs you" })).toBeVisible();
  });

  it.each([2, 4, 6] as const)("makes the title a level %i heading when asked", (level) => {
    render(<StateMessage {...allClear} level={level} />);

    expect(screen.getByRole("heading", { level, name: "Nothing needs you" })).toBeVisible();
  });

  it("fills its container and centers its content with 56px above and below", () => {
    const { container } = render(<StateMessage {...allClear} />);

    expect(slot(container, "state-message")).toHaveClass(
      "size-full",
      "items-center",
      "justify-center",
      "text-center",
      "py-14",
    );
  });

  it("draws the neutral tone as a grey shield on a sunken badge", () => {
    const { container } = render(<StateMessage {...allClear} />);

    expect(slot(container, "state-message")).toHaveAttribute("data-tone", "neutral");
    expect(slot(container, "state-message-icon")).toHaveClass(
      "bg-surface-sunken",
      "border-border-subtle",
      "text-muted-foreground",
    );
    expect(container.querySelector("svg")).toHaveClass("lucide-shield-check", "size-4.5");
  });

  it("draws the danger tone as a red crossed cloud on a red badge", () => {
    const { container } = render(<StateMessage {...loadError} />);

    expect(slot(container, "state-message")).toHaveAttribute("data-tone", "danger");
    expect(slot(container, "state-message-icon")).toHaveClass(
      "bg-status-danger-subtle",
      "border-status-danger-border",
      "text-status-danger",
    );
    expect(container.querySelector("svg")).toHaveClass("lucide-cloud-off");
  });

  it("draws another icon when one is given, and hides the badge from screen readers", () => {
    const { container } = render(<StateMessage {...allClear} icon={SearchX} />);

    expect(container.querySelector("svg")).toHaveClass("lucide-search-x");
    expect(slot(container, "state-message-icon")).toHaveAttribute("aria-hidden", "true");
  });

  it("has no button unless an action is given", () => {
    render(<StateMessage {...allClear} />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("shows the action as the primary button and runs it", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<StateMessage {...loadError} action={{ label: "Try again", onClick }} />);

    const button = screen.getByRole("button", { name: "Try again" });
    expect(button).toHaveAttribute("data-variant", "default");
    expect(button).toHaveAttribute("data-size", "default");

    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("reaches the action with Tab and runs it with Enter", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<StateMessage {...loadError} action={{ label: "Try again", onClick }} />);

    await user.tab();
    expect(screen.getByRole("button", { name: "Try again" })).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("blocks the action while it is loading", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <StateMessage {...loadError} action={{ label: "Trying again", onClick, loading: true }} />,
    );

    const button = screen.getByRole("button", { name: "Trying again" });
    expect(button).toHaveAttribute("aria-disabled", "true");

    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("accepts a class from the caller", () => {
    const { container } = render(<StateMessage {...allClear} className="min-h-80" />);

    expect(slot(container, "state-message")).toHaveClass("min-h-80", "py-14");
  });
});
