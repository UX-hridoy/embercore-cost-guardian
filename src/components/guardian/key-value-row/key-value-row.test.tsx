import { render, screen } from "@testing-library/react";

import { KeyValueList, KeyValueRow } from "./key-value-row";

function row(): HTMLElement {
  const element = document.querySelector<HTMLElement>("[data-slot=key-value-row]");
  if (!element) throw new Error("No row was rendered");
  return element;
}

describe("KeyValueList", () => {
  it("is a description list that stacks its rows with a line between them", () => {
    const { container } = render(
      <KeyValueList>
        <KeyValueRow label="Stops" value="3 × H100" />
      </KeyValueList>,
    );

    const list = container.querySelector("dl");
    expect(list).toHaveAttribute("data-orientation", "vertical");
    expect(list).toHaveClass("flex-col", "divide-y", "divide-border-subtle");
  });

  it("sets rows side by side, without lines, when horizontal", () => {
    const { container } = render(
      <KeyValueList orientation="horizontal">
        <KeyValueRow layout="stacked" label="Watching" value="12 GPUs · 4 clusters" />
      </KeyValueList>,
    );

    const list = container.querySelector("dl");
    expect(list).toHaveAttribute("data-orientation", "horizontal");
    expect(list).toHaveClass("gap-6");
    expect(list).not.toHaveClass("divide-y");
  });

  it("holds only groups of a term and its descriptions, which keeps the HTML valid", () => {
    const { container } = render(
      <KeyValueList>
        <KeyValueRow label="Stops" value="3 × H100" amount="$8.97/hr" />
        <KeyValueRow layout="stacked" label="Watching" value="12 GPUs" />
        <KeyValueRow
          layout="icon"
          icon="keep"
          label="Keeps"
          value="A snapshot"
          amount="$0.40/day"
        />
      </KeyValueList>,
    );

    const groups = Array.from(container.querySelectorAll("dl > *"));
    expect(groups).toHaveLength(3);
    for (const group of groups) {
      expect(group.tagName).toBe("DIV");
      const children = Array.from(group.children).map((child) => child.tagName);
      expect(children[0]).toBe("DT");
      expect(children.slice(1).every((tag) => tag === "DD")).toBe(true);
    }
  });
});

describe("KeyValueRow", () => {
  it("is read as a term followed by its value", () => {
    render(
      <KeyValueList>
        <KeyValueRow label="Stops" value="3 × H100 in training-cluster-2" />
      </KeyValueList>,
    );

    expect(screen.getByRole("term")).toHaveTextContent("Stops");
    expect(screen.getByRole("definition")).toHaveTextContent("3 × H100 in training-cluster-2");
  });

  it("uses the row layout unless told otherwise", () => {
    render(
      <KeyValueList>
        <KeyValueRow label="Stops" value="3 × H100" />
      </KeyValueList>,
    );

    expect(row()).toHaveAttribute("data-layout", "row");
    expect(row()).toHaveClass("items-baseline", "gap-4", "py-3");
    expect(screen.getByRole("term")).toHaveClass("w-24");
  });

  it("puts the label over the value in the stacked layout", () => {
    render(
      <KeyValueList orientation="horizontal">
        <KeyValueRow layout="stacked" label="Watching" value="12 GPUs · 4 clusters" />
      </KeyValueList>,
    );

    expect(row()).toHaveAttribute("data-layout", "stacked");
    expect(row()).toHaveClass("flex-col", "gap-1");
    expect(screen.getByRole("term")).not.toHaveClass("w-24");
  });

  it("shows the amount as a second description, exactly as given", () => {
    render(
      <KeyValueList>
        <KeyValueRow label="Saves" value="If it stays idle" amount="up to $214.88/day" />
      </KeyValueList>,
    );

    const descriptions = screen.getAllByRole("definition");
    expect(descriptions).toHaveLength(2);
    expect(descriptions[1]).toHaveTextContent(/^up to \$214\.88\/day$/);
    expect(descriptions[1]).toHaveClass("text-mono-sm", "whitespace-nowrap");
  });

  it("has no amount unless one is given", () => {
    render(
      <KeyValueList>
        <KeyValueRow layout="icon" icon="lose" label="Not kept" value="Programs in memory" />
      </KeyValueList>,
    );

    expect(screen.getAllByRole("definition")).toHaveLength(1);
    expect(row()).toHaveClass("grid-cols-1");
  });

  it.each([
    ["stop", "text-data-secondary"],
    ["keep", "text-status-success"],
    ["lose", "text-status-warning"],
    ["save", "text-money-saved"],
    ["lock", "text-muted-foreground"],
    ["time", "text-data-secondary"],
    ["restart", "text-data-secondary"],
    ["info", "text-data-secondary"],
  ] as const)("draws the %s icon in its color", (icon, colorClass) => {
    render(
      <KeyValueList>
        <KeyValueRow layout="icon" icon={icon} label="Label" value="Value" />
      </KeyValueList>,
    );

    expect(row()).toHaveAttribute("data-icon", icon);
    expect(row().querySelector("svg")).toHaveClass(colorClass);
  });

  it("hides the icon from screen readers, so the label alone names the row", () => {
    render(
      <KeyValueList>
        <KeyValueRow layout="icon" icon="keep" label="Keeps" value="A snapshot" />
      </KeyValueList>,
    );

    expect(row().querySelector("[data-slot=key-value-icon]")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByRole("term")).toHaveTextContent(/^Keeps$/);
  });

  it("draws no icon in the row and stacked layouts", () => {
    render(
      <KeyValueList>
        <KeyValueRow label="Stops" value="3 × H100" />
      </KeyValueList>,
    );

    expect(row().querySelector("svg")).toBeNull();
  });

  it("passes a class to the row", () => {
    render(
      <KeyValueList>
        <KeyValueRow label="Stops" value="3 × H100" className="py-2" />
      </KeyValueList>,
    );

    expect(row()).toHaveClass("py-2");
    expect(row()).not.toHaveClass("py-3");
  });
});
