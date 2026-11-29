import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Plus } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Button } from "./button";
import { Icon } from "./icon";

describe("Button", () => {
  it("renders a button with its label as the accessible name", () => {
    render(<Button>Review &amp; fix</Button>);

    expect(screen.getByRole("button", { name: "Review & fix" })).toBeInTheDocument();
  });

  it("uses the primary variant and default size unless told otherwise", () => {
    render(<Button>Save</Button>);

    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toHaveAttribute("data-variant", "default");
    expect(button).toHaveAttribute("data-size", "default");
  });

  it.each(["secondary", "outline", "ghost", "link", "destructive"] as const)(
    "applies the %s variant",
    (variant) => {
      render(<Button variant={variant}>Action</Button>);

      expect(screen.getByRole("button", { name: "Action" })).toHaveAttribute(
        "data-variant",
        variant,
      );
    },
  );

  it("calls onClick when pressed with the mouse or the keyboard", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Snooze</Button>);

    await user.click(screen.getByRole("button", { name: "Snooze" }));
    await user.keyboard("{Enter}");

    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("does not call onClick when disabled", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button onClick={onClick} disabled>
        Review
      </Button>,
    );

    await user.click(screen.getByRole("button", { name: "Review" }));

    expect(onClick).not.toHaveBeenCalled();
  });

  it("while loading, is busy, says it is off and shows a spinner", () => {
    const { container } = render(<Button loading>Stopping</Button>);

    const button = screen.getByRole("button", { name: "Stopping" });
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).toHaveAttribute("data-loading");
    expect(button).toBeEnabled();
    expect(container.querySelector("svg.animate-spin")).toBeInTheDocument();
  });

  it("ignores clicks, Enter and Space while loading", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button onClick={onClick} loading>
        Stopping
      </Button>,
    );

    const button = screen.getByRole("button", { name: "Stopping" });
    await user.click(button);
    button.focus();
    await user.keyboard("{Enter}");
    await user.keyboard(" ");

    expect(onClick).not.toHaveBeenCalled();
  });

  it("keeps focus when it turns busy after a keyboard press, and ignores a second press", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    function Harness() {
      const [loading, setLoading] = useState(false);
      return (
        <Button
          loading={loading}
          onClick={() => {
            onClick();
            setLoading(true);
          }}
        >
          Export
        </Button>
      );
    }
    render(<Harness />);

    await user.tab();
    const button = screen.getByRole("button", { name: "Export" });
    expect(button).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toHaveFocus();

    await user.keyboard("{Enter}");
    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("does not submit its form while loading", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Button type="submit" loading>
          Saving
        </Button>
      </form>,
    );

    await user.click(screen.getByRole("button", { name: "Saving" }));

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("stays natively disabled when disabled, even while loading", () => {
    render(
      <>
        <Button disabled>Review</Button>
        <Button disabled loading>
          Stopping
        </Button>
      </>,
    );

    for (const name of ["Review", "Stopping"]) {
      const button = screen.getByRole("button", { name });
      expect(button).toBeDisabled();
      expect(button).not.toHaveAttribute("aria-disabled");
    }
  });

  it("hides a decorative icon from screen readers", () => {
    const { container } = render(
      <Button>
        <Icon icon={Plus} />
        Add guardrail
      </Button>,
    );

    expect(screen.getByRole("button", { name: "Add guardrail" })).toBeInTheDocument();
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("takes its name from aria-label when it holds only an icon", () => {
    render(
      <Button size="icon" aria-label="Open guardrails">
        <Icon icon={Plus} />
      </Button>,
    );

    expect(screen.getByRole("button", { name: "Open guardrails" })).toBeInTheDocument();
  });

  it("puts the button look on a link when asChild is set", () => {
    render(
      <Button asChild variant="outline">
        <a href="/activity">View activity</a>
      </Button>,
    );

    const link = screen.getByRole("link", { name: "View activity" });
    expect(link).toHaveAttribute("href", "/activity");
    expect(link).toHaveAttribute("data-variant", "outline");
  });

  it("draws icons at the product's stroke weight of 1.5", () => {
    const { container } = render(<Icon icon={Plus} />);

    expect(container.querySelector("svg")).toHaveAttribute("stroke-width", "1.5");
  });
});
