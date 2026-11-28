import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { SettingRow, type SettingOption } from "./setting-row";

const autonomy: SettingOption[] = [
  { value: "suggest", label: "Suggest" },
  { value: "ask-first", label: "Ask first" },
  { value: "automatic", label: "Automatic" },
];

const durations: SettingOption[] = [
  { value: "1h", label: "1 hour" },
  { value: "2h", label: "2 hours" },
  { value: "4h", label: "4 hours" },
];

function row(container: HTMLElement): HTMLElement {
  const element = container.querySelector<HTMLElement>("[data-slot=setting-row]");
  if (!element) throw new Error("No setting row was rendered");
  return element;
}

/** The text of every element an `aria-describedby` or `aria-labelledby` list points at. */
function textOf(ids: string | null): string[] {
  return (ids ?? "")
    .split(" ")
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent ?? `missing: ${id}`);
}

describe("SettingRow", () => {
  it("renders the title and the description", () => {
    const { container } = render(
      <SettingRow title="Warn me" description="Guardian sends an alert." />,
    );

    expect(screen.getByText("Warn me")).toHaveClass("text-sm", "font-medium", "leading-5");
    expect(screen.getByText("Guardian sends an alert.")).toHaveClass(
      "text-caption",
      "text-muted-foreground",
    );
    expect(row(container)).toHaveAttribute("data-control", "none");
  });

  it("has a line below, removed on the last row by its position", () => {
    const { container } = render(<SettingRow title="Warn me" />);

    expect(row(container)).toHaveClass("border-b", "border-border-subtle", "last:border-b-0");
  });

  it("draws no control and no description when none is given", () => {
    const { container } = render(<SettingRow title="Warn me" />);

    expect(container.querySelector("[data-slot=setting-row-description]")).toBeNull();
    expect(container.querySelector("button,input")).toBeNull();
  });

  it("gives two rows different ids", () => {
    render(
      <>
        <SettingRow control="input" title="Warn me" value="80%" onValueChange={() => {}} />
        <SettingRow control="input" title="Propose a pause" value="95%" onValueChange={() => {}} />
      </>,
    );

    const warn = screen.getByRole("textbox", { name: "Warn me" });
    const pause = screen.getByRole("textbox", { name: "Propose a pause" });
    expect(warn.id).not.toBe("");
    expect(warn.id).not.toBe(pause.id);
  });

  describe("switch", () => {
    function renderSwitch(props: { checked?: boolean; disabled?: boolean } = {}) {
      const onCheckedChange = vi.fn();
      render(
        <SettingRow
          control="switch"
          title="Hard stop at 100%"
          description="Stops unprotected jobs without asking."
          checked={props.checked ?? false}
          onCheckedChange={onCheckedChange}
          disabled={props.disabled}
        />,
      );
      return { onCheckedChange, control: screen.getByRole("switch") };
    }

    it("is named by the title and described by the description", () => {
      const { control } = renderSwitch();

      expect(control).toHaveAccessibleName("Hard stop at 100%");
      expect(control).toHaveAccessibleDescription("Stops unprotected jobs without asking.");
      expect(control).not.toBeChecked();
    });

    it("reports a change from the mouse, the keyboard and a click on the title", async () => {
      const user = userEvent.setup();
      const { onCheckedChange, control } = renderSwitch();

      await user.click(control);
      expect(onCheckedChange).toHaveBeenLastCalledWith(true);

      await user.keyboard(" ");
      expect(onCheckedChange).toHaveBeenCalledTimes(2);

      await user.click(screen.getByText("Hard stop at 100%"));
      expect(onCheckedChange).toHaveBeenCalledTimes(3);
    });

    it("shows the state it is given and keeps none of its own", async () => {
      const user = userEvent.setup();
      const { control } = renderSwitch({ checked: true });

      expect(control).toBeChecked();
      await user.click(control);
      expect(control).toBeChecked();
    });

    it("cannot be changed when disabled", async () => {
      const user = userEvent.setup();
      const { onCheckedChange, control } = renderSwitch({ disabled: true });

      expect(control).toBeDisabled();
      await user.click(control);
      expect(onCheckedChange).not.toHaveBeenCalled();
    });
  });

  describe("input", () => {
    function renderInput(props: { error?: string; description?: string } = {}) {
      const onValueChange = vi.fn();
      const { container } = render(
        <SettingRow
          control="input"
          title="Warn me"
          description={"description" in props ? props.description : "Guardian sends an alert."}
          value="80"
          onValueChange={onValueChange}
          error={props.error}
          inputProps={{ inputMode: "numeric", name: "warnAt" }}
        />,
      );
      return { onValueChange, container, control: screen.getByRole("textbox") };
    }

    it("is labelled by the title through a real label", () => {
      const { control } = renderInput();

      const label = screen.getByText("Warn me");
      expect(label.tagName).toBe("LABEL");
      expect(label).toHaveAttribute("for", control.id);
      expect(control).toHaveAccessibleName("Warn me");
      expect(control).toHaveValue("80");
    });

    it("is described by the description and is not marked invalid", () => {
      const { control } = renderInput();

      expect(control).toHaveAccessibleDescription("Guardian sends an alert.");
      expect(control).not.toHaveAttribute("aria-invalid");
    });

    it("reports each keystroke as the new text", async () => {
      const user = userEvent.setup();
      const { onValueChange, control } = renderInput();

      await user.type(control, "5");
      expect(onValueChange).toHaveBeenLastCalledWith("805");
    });

    it("passes extra field attributes through, but keeps its own id", () => {
      const { control } = renderInput();

      expect(control).toHaveAttribute("inputmode", "numeric");
      expect(control).toHaveAttribute("name", "warnAt");
    });

    it("shows an error in red under the field, marks it invalid and reads both texts with it", () => {
      const { container, control } = renderInput({ error: "Must be below 95%." });

      const message = screen.getByText("Must be below 95%.");
      expect(message).toHaveClass("text-destructive", "text-sm");
      expect(container.querySelector("[data-slot=setting-row-field]")).toContainElement(message);
      expect(control).toHaveAttribute("aria-invalid", "true");
      expect(textOf(control.getAttribute("aria-describedby"))).toEqual([
        "Guardian sends an alert.",
        "Must be below 95%.",
      ]);
      expect(screen.getByText("Guardian sends an alert.")).toBeInTheDocument();
    });

    it("is described by the error alone when there is no description", () => {
      const { control } = renderInput({ error: "Must be below 95%.", description: undefined });

      expect(textOf(control.getAttribute("aria-describedby"))).toEqual(["Must be below 95%."]);
    });

    it("has no description attribute when there is nothing to read", () => {
      const { control } = renderInput({ description: undefined });

      expect(control).not.toHaveAttribute("aria-describedby");
    });

    it("sits in the 180px column", () => {
      const { container } = renderInput();

      expect(container.querySelector("[data-slot=setting-row-field]")).toHaveClass("w-45");
    });
  });

  describe("select", () => {
    function renderSelect(props: { error?: string } = {}) {
      const onValueChange = vi.fn();
      render(
        <SettingRow
          control="select"
          title="Idle for at least"
          description="All five signals must agree."
          value="2h"
          onValueChange={onValueChange}
          options={durations}
          error={props.error}
        />,
      );
      return { onValueChange, control: screen.getByRole("combobox") };
    }

    it("is named by the title, described by the description and shows the chosen option", () => {
      const { control } = renderSelect();

      expect(control).toHaveAccessibleName("Idle for at least");
      expect(control).toHaveAccessibleDescription("All five signals must agree.");
      expect(control).toHaveTextContent("2 hours");
    });

    it("opens from the keyboard and reports the option chosen", async () => {
      const user = userEvent.setup();
      const { onValueChange, control } = renderSelect();

      control.focus();
      await user.keyboard("{Enter}");
      await user.click(await screen.findByRole("option", { name: "4 hours" }));

      expect(onValueChange).toHaveBeenCalledWith("4h");
    });

    it("marks the trigger invalid and reads the error with it", () => {
      const { control } = renderSelect({ error: "Choose a duration." });

      expect(control).toHaveAttribute("aria-invalid", "true");
      expect(textOf(control.getAttribute("aria-describedby"))).toEqual([
        "All five signals must agree.",
        "Choose a duration.",
      ]);
    });
  });

  describe("choice", () => {
    function renderChoice(options: SettingOption[] = autonomy, value = "ask-first") {
      const onValueChange = vi.fn();
      render(
        <SettingRow
          control="choice"
          title="Stop idle GPUs"
          description="Snapshot first. Undo for 10 minutes."
          value={value}
          onValueChange={onValueChange}
          options={options}
        />,
      );
      return { onValueChange, group: screen.getByRole("radiogroup") };
    }

    it("is a radio group named by the title and described by the description", () => {
      const { group } = renderChoice();

      expect(group).toHaveAccessibleName("Stop idle GPUs");
      expect(group).toHaveAccessibleDescription("Snapshot first. Undo for 10 minutes.");
      expect(screen.getByText("Stop idle GPUs").tagName).toBe("SPAN");
    });

    it("shows every option as a radio, with the chosen one checked", () => {
      const { group } = renderChoice();

      const options = within(group).getAllByRole("radio");
      expect(options.map((option) => option.textContent)).toEqual([
        "Suggest",
        "Ask first",
        "Automatic",
      ]);
      expect(options.map((option) => option.getAttribute("aria-checked"))).toEqual([
        "false",
        "true",
        "false",
      ]);
    });

    it("uses the outlined small toggles", () => {
      const { group } = renderChoice();

      expect(group).toHaveAttribute("data-variant", "outline");
      expect(group).toHaveAttribute("data-size", "sm");
    });

    it("reports another option when it is chosen", async () => {
      const user = userEvent.setup();
      const { onValueChange } = renderChoice();

      await user.click(screen.getByRole("radio", { name: "Automatic" }));
      expect(onValueChange).toHaveBeenCalledWith("automatic");
    });

    it("keeps one option chosen: pressing the chosen one again reports nothing", async () => {
      const user = userEvent.setup();
      const { onValueChange } = renderChoice();

      await user.click(screen.getByRole("radio", { name: "Ask first" }));
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it("moves between options with the arrow keys", async () => {
      const user = userEvent.setup();
      renderChoice();

      await user.tab();
      expect(screen.getByRole("radio", { name: "Ask first" })).toHaveFocus();

      await user.keyboard("{ArrowRight}");
      expect(screen.getByRole("radio", { name: "Automatic" })).toHaveFocus();
    });

    it("disables single options, which then cannot be chosen", async () => {
      const user = userEvent.setup();
      const { onValueChange } = renderChoice(
        [
          { value: "suggest", label: "Suggest" },
          { value: "ask-first", label: "Ask first", disabled: true },
          { value: "automatic", label: "Automatic", disabled: true },
        ],
        "suggest",
      );

      expect(screen.getByRole("radio", { name: "Suggest" })).toBeEnabled();
      expect(screen.getByRole("radio", { name: "Ask first" })).toBeDisabled();
      expect(screen.getByRole("radio", { name: "Automatic" })).toBeDisabled();

      await user.click(screen.getByRole("radio", { name: "Automatic" }));
      expect(onValueChange).not.toHaveBeenCalled();
    });
  });

  describe("button", () => {
    function renderButton(disabled = false) {
      const onAction = vi.fn();
      render(
        <SettingRow
          control="button"
          title="prod-inference"
          description="4 × L40S · serving endpoint · protected by Sam"
          actionLabel="Remove"
          onAction={onAction}
          disabled={disabled}
        />,
      );
      return { onAction, control: screen.getByRole("button") };
    }

    it("is named by its own words and then the title", () => {
      const { control } = renderButton();

      expect(control).toHaveTextContent("Remove");
      expect(control).toHaveAccessibleName("Remove prod-inference");
      expect(control).toHaveAccessibleDescription("4 × L40S · serving endpoint · protected by Sam");
    });

    it("is the quiet small button and never submits a form", () => {
      const { control } = renderButton();

      expect(control).toHaveAttribute("data-variant", "ghost");
      expect(control).toHaveAttribute("data-size", "sm");
      expect(control).toHaveAttribute("type", "button");
    });

    it("calls its action from the mouse and the keyboard", async () => {
      const user = userEvent.setup();
      const { onAction, control } = renderButton();

      await user.click(control);
      await user.keyboard("{Enter}");
      expect(onAction).toHaveBeenCalledTimes(2);
    });

    it("does nothing when disabled", async () => {
      const user = userEvent.setup();
      const { onAction, control } = renderButton(true);

      expect(control).toBeDisabled();
      await user.click(control);
      expect(onAction).not.toHaveBeenCalled();
    });
  });

  it("passes a class to the row", () => {
    const { container } = render(<SettingRow title="Warn me" className="last:border-b" />);

    expect(row(container)).toHaveClass("last:border-b");
    expect(row(container)).not.toHaveClass("last:border-b-0");
  });
});
