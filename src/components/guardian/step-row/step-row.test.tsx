import { render, screen, within } from "@testing-library/react";

import { StepRow, Steps, type StepState } from "./step-row";

function slot(item: HTMLElement, name: string): HTMLElement {
  const element = item.querySelector<HTMLElement>(`[data-slot=${name}]`);
  if (!element) throw new Error(`The step has no ${name}`);
  return element;
}

function renderStep(props: Partial<Parameters<typeof StepRow>[0]> & { state: StepState }) {
  render(
    <Steps>
      <StepRow number="01" text="Take a snapshot of the disk" {...props} />
    </Steps>,
  );
  return screen.getByRole("listitem");
}

describe("Steps", () => {
  it("is an ordered list whose items are the steps, in order", () => {
    const { container } = render(
      <Steps>
        <StepRow state="done" number="01" text="Re-check that it is still idle" />
        <StepRow state="active" number="02" text="Take a snapshot of the disk" />
        <StepRow state="pending" number="03" text="Stop the 3 instances" />
      </Steps>,
    );

    const list = screen.getByRole("list");
    expect(list.tagName).toBe("OL");
    expect(list).toHaveAttribute("role", "list");
    expect(Array.from(container.querySelectorAll("ol > *")).map((item) => item.tagName)).toEqual([
      "LI",
      "LI",
      "LI",
    ]);
    expect(
      within(list)
        .getAllByRole("listitem")
        .map((item) => slot(item, "step-text").textContent),
    ).toEqual([
      "Re-check that it is still idle",
      "Take a snapshot of the disk",
      "Stop the 3 instances",
    ]);
  });

  it("marks only the running step as the current one", () => {
    render(
      <Steps>
        <StepRow state="done" number="01" text="Re-check that it is still idle" />
        <StepRow state="active" number="02" text="Take a snapshot of the disk" />
        <StepRow state="pending" number="03" text="Stop the 3 instances" />
      </Steps>,
    );

    const [first, second, third] = screen.getAllByRole("listitem");
    expect(first).not.toHaveAttribute("aria-current");
    expect(second).toHaveAttribute("aria-current", "step");
    expect(third).not.toHaveAttribute("aria-current");
  });
});

describe("StepRow", () => {
  it("shows its number while it has not started", () => {
    const item = renderStep({ state: "pending" });

    expect(slot(item, "step-indicator")).toHaveTextContent("01");
    expect(item.querySelector("svg")).toBeNull();
  });

  it.each([
    ["active", "Running"],
    ["done", "Done"],
    ["failed", "Failed"],
    ["cancelled", "Cancelled"],
  ] as const)("shows an icon and the word for the %s state", (state, word) => {
    const item = renderStep({ state });

    expect(item).toHaveAttribute("data-state", state);
    expect(slot(item, "step-indicator").querySelector("svg")).not.toBeNull();
    expect(slot(item, "step-indicator")).not.toHaveTextContent("01");
    expect(slot(item, "step-status")).toHaveTextContent(new RegExp(`^${word}$`));
    expect(slot(item, "step-status")).not.toHaveClass("sr-only");
  });

  it("gives screen readers the state of a step that has not started, with nothing visible", () => {
    const item = renderStep({ state: "pending" });

    expect(slot(item, "step-status")).toHaveTextContent(/^Not started$/);
    expect(slot(item, "step-status")).toHaveClass("sr-only");
  });

  it("reads the state ahead of a note that says something else", () => {
    const item = renderStep({ state: "pending", status: "about 2 min" });

    const status = slot(item, "step-status");
    expect(status).toHaveTextContent(/^Not started, about 2 min$/);
    expect(status).not.toHaveClass("sr-only");
    expect(within(status).getByText(/^Not started,/)).toHaveClass("sr-only");
  });

  it("reads a reason after the state word", () => {
    const item = renderStep({ state: "cancelled", status: "Busy again" });

    expect(slot(item, "step-status")).toHaveTextContent(/^Cancelled, Busy again$/);
  });

  it("does not say the state twice when the note is the state word", () => {
    const item = renderStep({ state: "pending", status: "Not started" });

    expect(slot(item, "step-status")).toHaveTextContent(/^Not started$/);
    expect(slot(item, "step-status").querySelector(".sr-only")).toBeNull();
  });

  it("keeps the state word for screen readers when the note is hidden", () => {
    const item = renderStep({ state: "done", hideStatus: true });

    expect(slot(item, "step-status")).toHaveTextContent(/^Done$/);
    expect(slot(item, "step-status")).toHaveClass("sr-only");
  });

  it("hides the indicator and the joining line from screen readers", () => {
    const item = renderStep({ state: "failed" });

    expect(slot(item, "step-rail")).toHaveAttribute("aria-hidden", "true");
    expect(slot(item, "step-rail")).toContainElement(slot(item, "step-indicator"));
    expect(slot(item, "step-rail")).toContainElement(slot(item, "step-connector"));
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("hides the joining line on the last step of the list by its position", () => {
    const item = renderStep({ state: "pending" });

    expect(item).toHaveClass("group/step");
    expect(slot(item, "step-connector")).toHaveClass("group-last/step:hidden");
  });

  it("styles the running step from aria-current", () => {
    const item = renderStep({ state: "active" });

    expect(item).toHaveAttribute("aria-current", "step");
    expect(slot(item, "step-indicator")).toHaveClass(
      "group-aria-[current=step]/step:border-primary-border",
      "group-aria-[current=step]/step:bg-primary-subtle",
      "group-aria-[current=step]/step:text-data-secondary",
    );
    expect(slot(item, "step-status")).toHaveClass(
      "group-aria-[current=step]/step:text-data-secondary",
    );
  });

  it("turns the spinner, and holds it still under reduced motion", () => {
    const item = renderStep({ state: "active" });

    expect(item.querySelector("svg")).toHaveClass("animate-spin", "motion-reduce:animate-none");
  });

  it.each([
    ["pending", "bg-surface-sunken", "text-foreground", "text-muted-foreground"],
    ["done", "bg-status-success-subtle", "text-muted-foreground", "text-muted-foreground"],
    ["failed", "bg-status-danger-subtle", "text-foreground", "text-status-danger"],
    ["cancelled", "bg-status-warning-subtle", "text-foreground", "text-status-warning"],
  ] as const)("colors the %s state", (state, indicatorClass, textClass, statusClass) => {
    const item = renderStep({ state, status: "A note" });

    expect(slot(item, "step-indicator")).toHaveClass(indicatorClass);
    expect(slot(item, "step-text")).toHaveClass(textClass);
    expect(slot(item, "step-status")).toHaveClass(statusClass);
  });

  it("passes a class to the list item", () => {
    const item = renderStep({ state: "pending", className: "mt-2" });

    expect(item).toHaveClass("mt-2");
  });
});
