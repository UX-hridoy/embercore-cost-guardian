import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";

import { ToggleGroup, ToggleGroupItem } from "./toggle-group";

/** The time range: exactly one option stays on. */
function TimeRange({ onChange }: { onChange?: (value: string) => void }) {
  const [range, setRange] = useState("7d");

  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      aria-label="Time range"
      value={range}
      onValueChange={(next) => {
        if (!next) return;
        setRange(next);
        onChange?.(next);
      }}
    >
      <ToggleGroupItem value="24h">24 hours</ToggleGroupItem>
      <ToggleGroupItem value="7d">7 days</ToggleGroupItem>
      <ToggleGroupItem value="month">This month</ToggleGroupItem>
    </ToggleGroup>
  );
}

/** "Delete idle storage": only Suggest can be chosen. */
function SuggestOnly() {
  return (
    <ToggleGroup type="single" variant="outline" size="sm" aria-label="Autonomy" value="suggest">
      <ToggleGroupItem value="suggest">Suggest</ToggleGroupItem>
      <ToggleGroupItem value="ask" disabled>
        Ask first
      </ToggleGroupItem>
      <ToggleGroupItem value="auto" disabled>
        Automatic
      </ToggleGroupItem>
    </ToggleGroup>
  );
}

describe("ToggleGroup", () => {
  it("renders a named radio group when one option is chosen", () => {
    render(<TimeRange />);

    expect(screen.getByRole("radiogroup", { name: "Time range" })).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
    expect(screen.getByRole("radio", { name: "7 days" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "24 hours" })).not.toBeChecked();
  });

  it("passes its variant and size to every option", () => {
    render(<TimeRange />);

    for (const option of screen.getAllByRole("radio")) {
      expect(option).toHaveAttribute("data-variant", "outline");
      expect(option).toHaveAttribute("data-size", "sm");
    }
  });

  it("uses the default variant and size unless told otherwise", () => {
    render(
      <ToggleGroup type="single" aria-label="Time range">
        <ToggleGroupItem value="24h">24 hours</ToggleGroupItem>
      </ToggleGroup>,
    );

    const option = screen.getByRole("radio", { name: "24 hours" });
    expect(option).toHaveAttribute("data-variant", "default");
    expect(option).toHaveAttribute("data-size", "default");
  });

  it("moves the choice when another option is clicked", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TimeRange onChange={onChange} />);

    await user.click(screen.getByRole("radio", { name: "This month" }));

    expect(screen.getByRole("radio", { name: "This month" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "7 days" })).not.toBeChecked();
    expect(onChange).toHaveBeenCalledWith("month");
  });

  it("keeps exactly one option on when the chosen one is clicked again", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TimeRange onChange={onChange} />);

    await user.click(screen.getByRole("radio", { name: "7 days" }));

    expect(screen.getByRole("radio", { name: "7 days" })).toBeChecked();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("is one Tab stop; the arrow keys move between options and Space chooses", async () => {
    const user = userEvent.setup();
    render(<TimeRange />);

    await user.tab();
    expect(screen.getByRole("radio", { name: "7 days" })).toHaveFocus();

    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "This month" })).toHaveFocus();

    await user.keyboard(" ");
    expect(screen.getByRole("radio", { name: "This month" })).toBeChecked();

    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(screen.getByRole("radio", { name: "24 hours" })).toHaveFocus();

    await user.tab();
    expect(document.body).toHaveFocus();
  });

  it("does not let a disabled option be chosen", async () => {
    const user = userEvent.setup();
    render(<SuggestOnly />);

    const askFirst = screen.getByRole("radio", { name: "Ask first" });
    expect(askFirst).toBeDisabled();
    expect(askFirst).not.toBeChecked();

    await user.click(askFirst);

    expect(askFirst).not.toBeChecked();
    expect(screen.getByRole("radio", { name: "Suggest" })).toBeChecked();
  });

  it("skips disabled options with the arrow keys", async () => {
    const user = userEvent.setup();
    render(<SuggestOnly />);

    await user.tab();
    expect(screen.getByRole("radio", { name: "Suggest" })).toHaveFocus();

    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "Suggest" })).toHaveFocus();
  });

  it("switches every option off when the group is disabled", () => {
    render(
      <ToggleGroup type="single" aria-label="Time range" disabled>
        <ToggleGroupItem value="24h">24 hours</ToggleGroupItem>
        <ToggleGroupItem value="7d">7 days</ToggleGroupItem>
      </ToggleGroup>,
    );

    for (const option of screen.getAllByRole("radio")) {
      expect(option).toBeDisabled();
    }
  });

  it("lets several options be on when type is multiple", async () => {
    const user = userEvent.setup();
    render(
      <ToggleGroup type="multiple" aria-label="Show on chart" defaultValue={["spend"]}>
        <ToggleGroupItem value="spend">Spend</ToggleGroupItem>
        <ToggleGroupItem value="waste">Waste</ToggleGroupItem>
      </ToggleGroup>,
    );

    await user.click(screen.getByRole("button", { name: "Waste" }));

    expect(screen.getByRole("toolbar", { name: "Show on chart" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Spend" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Waste" })).toHaveAttribute("aria-pressed", "true");
  });
});
