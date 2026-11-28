import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip";

function Example({ side }: { side?: "top" | "bottom" | "left" | "right" }) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger>us-east-1 / a100-…</TooltipTrigger>
        <TooltipContent side={side}>us-east-1 / a100-train-07</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

describe("Tooltip", () => {
  it("shows nothing until the trigger is hovered or focused", () => {
    render(<Example />);

    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("opens on hover", async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.hover(screen.getByRole("button", { name: "us-east-1 / a100-…" }));

    expect(await screen.findByRole("tooltip")).toHaveTextContent("us-east-1 / a100-train-07");
  });

  it("opens on keyboard focus and closes on Escape", async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.tab();
    expect(screen.getByRole("button", { name: "us-east-1 / a100-…" })).toHaveFocus();
    expect(await screen.findByRole("tooltip")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("describes its trigger to screen readers while open", async () => {
    const user = userEvent.setup();
    render(<Example />);

    const trigger = screen.getByRole("button", { name: "us-east-1 / a100-…" });
    await user.tab();
    await screen.findByRole("tooltip");

    expect(trigger).toHaveAccessibleDescription("us-east-1 / a100-train-07");
  });

  it.each(["top", "bottom", "left", "right"] as const)("can sit on the %s side", async (side) => {
    const user = userEvent.setup();
    render(<Example side={side} />);

    await user.tab();
    await screen.findByRole("tooltip");

    expect(document.querySelector("[data-slot='tooltip-content']")).toHaveAttribute(
      "data-side",
      side,
    );
  });

  it("can be held open from outside", () => {
    render(
      <TooltipProvider>
        <Tooltip open>
          <TooltipTrigger>Trigger</TooltipTrigger>
          <TooltipContent>Always here</TooltipContent>
        </Tooltip>
      </TooltipProvider>,
    );

    expect(screen.getByRole("tooltip")).toHaveTextContent("Always here");
  });
});
