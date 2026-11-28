import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ResourceList, ResourceListHeader, ResourceRow, resourceColumns } from "./resource-row";

function slot(row: HTMLElement, name: string): HTMLElement {
  const element = row.querySelector<HTMLElement>(`[data-slot=${name}]`);
  if (!element) throw new Error(`The row has no ${name}`);
  return element;
}

function renderClusterList(control?: React.ReactElement<{ className?: string }>) {
  render(
    <ResourceList label="Clusters">
      <ResourceListHeader visual="bars" name="Cluster" picture="GPUs" share="Use" cost="Cost" />
      <ResourceRow
        visual="bars"
        tone="wasted"
        title="training-cluster-2"
        subtitle="3 × H100 · idle 24 h"
        share="4%"
        cost="$8.97/hr"
        utilization={[12, 12, 16]}
        control={control}
      />
      <ResourceRow
        visual="bars"
        title="finetune-llama-70b"
        subtitle="4 × H200 · busy"
        share="92%"
        cost="$15.92/hr"
        utilization={[92, 88, 96, 83]}
      />
    </ResourceList>,
  );
  const [header, wasted, busy] = screen.getAllByRole("row");
  if (!header || !wasted || !busy) throw new Error("The list is missing a row");
  return { header, wasted, busy };
}

function renderSpendRow() {
  render(
    <ResourceList label="What is driving spend">
      <ResourceListHeader visual="meter" name="Driving spend" picture="Share" cost="Month" />
      <ResourceRow
        visual="meter"
        title="training-cluster-2"
        subtitle="Idle since Sunday"
        share="37%"
        cost="$3,049.17"
        percent={37}
      />
    </ResourceList>,
  );
  const [header, row] = screen.getAllByRole("row");
  if (!header || !row) throw new Error("The list is missing a row");
  return { header, row };
}

describe("ResourceList", () => {
  it("is a named table whose rows are the header and the resources", () => {
    renderClusterList();

    const table = screen.getByRole("table", { name: "Clusters" });
    expect(within(table).getAllByRole("row")).toHaveLength(3);
  });

  it("gives every column a heading", () => {
    const { header } = renderClusterList();

    expect(
      within(header)
        .getAllByRole("columnheader")
        .map((heading) => heading.textContent),
    ).toEqual(["Cluster", "GPUs", "Use", "Cost"]);
  });

  it("lets one heading span the picture and the share when no share heading is given", () => {
    const { header } = renderSpendRow();

    const headings = within(header).getAllByRole("columnheader");
    expect(headings.map((heading) => heading.textContent)).toEqual([
      "Driving spend",
      "Share",
      "Month",
    ]);
    expect(headings[1]).toHaveAttribute("aria-colspan", "2");
    expect(headings[1]).toHaveClass("col-span-2");
  });

  it("uses one column definition for the header and the rows", () => {
    const { header, wasted, busy } = renderClusterList();

    for (const row of [header, wasted, busy]) {
      expect(row).toHaveClass(...resourceColumns.bars.split(" "));
    }
  });

  it("has a column definition per picture that differs only in the picture's width", () => {
    const { header, row } = renderSpendRow();

    expect(header).toHaveClass(...resourceColumns.meter.split(" "));
    expect(row).toHaveClass(...resourceColumns.meter.split(" "));
    expect(resourceColumns.bars).toContain("--spacing(19)");
    expect(resourceColumns.meter).toContain("--spacing(30)");
    expect(resourceColumns.meter.replace("--spacing(30)", "--spacing(19)")).toBe(
      resourceColumns.bars,
    );
  });
});

describe("ResourceRow", () => {
  it("reads as a name followed by its cells", () => {
    const { busy } = renderClusterList();

    expect(within(busy).getByRole("rowheader")).toHaveTextContent(
      "finetune-llama-70b4 × H200 · busy",
    );
    expect(
      within(busy)
        .getAllByRole("cell")
        .map((cell) => cell.textContent),
    ).toEqual(["", "92%", "$15.92/hr"]);
  });

  it("draws one bar per GPU as decoration, because the text beside it says the same", () => {
    const { busy } = renderClusterList();

    const bars = slot(busy, "gpu-bars");
    expect(bars).toHaveAttribute("aria-hidden", "true");
    expect(bars).toHaveAttribute("data-state", "busy");
    expect(bars.querySelectorAll("[data-slot=gpu-bar]")).toHaveLength(4);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("turns the bars, the subtitle and the share ember in the wasted tone, with words that say why", () => {
    const { wasted } = renderClusterList();

    expect(wasted).toHaveAttribute("data-tone", "wasted");
    expect(slot(wasted, "gpu-bars")).toHaveAttribute("data-state", "idle");
    expect(slot(wasted, "resource-row-subtitle")).toHaveClass("text-money-wasted");
    expect(slot(wasted, "resource-row-subtitle")).toHaveTextContent("idle 24 h");
    expect(slot(wasted, "resource-row-share")).toHaveClass("text-money-wasted");
    expect(slot(wasted, "resource-row-cost")).toHaveClass("text-foreground");
  });

  it("keeps the default tone in the main and muted text colors", () => {
    const { busy } = renderClusterList();

    expect(busy).toHaveAttribute("data-tone", "default");
    expect(slot(busy, "resource-row-subtitle")).toHaveClass("text-muted-foreground");
    expect(slot(busy, "resource-row-share")).toHaveClass("text-foreground");
  });

  it("draws a meter filled to the percentage, hidden from screen readers", () => {
    const { row } = renderSpendRow();

    const meter = slot(row, "tick-meter");
    expect(slot(row, "tick-meter-fill")).toHaveStyle({ width: "37%" });
    expect(meter).toHaveClass("h-3.5", "w-full");
    expect(meter).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("meter")).not.toBeInTheDocument();
    expect(slot(row, "resource-row-share")).toHaveTextContent("37%");
  });

  it("shows the figures exactly as given, on one line", () => {
    const { row } = renderSpendRow();

    expect(slot(row, "resource-row-cost")).toHaveTextContent("$3,049.17");
    expect(slot(row, "resource-row-cost")).toHaveClass("truncate", "text-right");
    expect(slot(row, "resource-row-title")).toHaveClass("truncate");
    expect(slot(row, "resource-row-subtitle")).toHaveClass("truncate");
  });

  it("is not a control itself: no Tab stop and no click role", async () => {
    const user = userEvent.setup();
    const { busy } = renderClusterList();

    expect(busy).not.toHaveAttribute("tabindex");
    expect(within(busy).queryByRole("button")).not.toBeInTheDocument();
    expect(within(busy).queryByRole("link")).not.toBeInTheDocument();

    await user.tab();
    expect(document.body).toHaveFocus();
  });

  it("fills on hover, and has no line under the last row", () => {
    const { busy } = renderClusterList();

    expect(busy).toHaveClass("hover:bg-muted", "border-b", "last:border-b-0");
    expect(busy).toHaveClass("motion-reduce:transition-none");
  });

  it("puts the title in the control it is given, a real button reached with Tab", async () => {
    const onOpen = vi.fn();
    const user = userEvent.setup();
    const { wasted } = renderClusterList(<button type="button" onClick={onOpen} />);

    const button = within(wasted).getByRole("button", { name: "training-cluster-2" });
    expect(button).toHaveAttribute("data-slot", "resource-row-control");
    expect(wasted.querySelector("[data-slot=resource-row-title]")).toBeNull();

    await user.tab();
    expect(button).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("stretches the control's click area over the row and shows focus on the row", () => {
    const { wasted } = renderClusterList(<button type="button" />);

    expect(wasted).toHaveClass("relative");
    expect(within(wasted).getByRole("button")).toHaveClass(
      "after:absolute",
      "after:inset-0",
      "outline-none",
    );
    expect(wasted).toHaveClass(
      "has-[[data-slot=resource-row-control]:focus-visible]:bg-muted",
      "has-[[data-slot=resource-row-control]:focus-visible]:inset-ring-2",
      "has-[[data-slot=resource-row-control]:focus-visible]:inset-ring-ring",
    );
  });

  it("works with a link as its control, keeping the link's own class", () => {
    render(
      <ResourceList label="Clusters">
        <ResourceRow
          visual="bars"
          title="prod-inference"
          subtitle="4 × L40S · protected"
          share="71%"
          cost="$4.76/hr"
          utilization={[71]}
          control={<a href="/instances/prod-inference" className="cursor-pointer" />}
        />
      </ResourceList>,
    );

    const link = screen.getByRole("link", { name: "prod-inference" });
    expect(link).toHaveAttribute("href", "/instances/prod-inference");
    expect(link).toHaveClass("cursor-pointer", "truncate");
  });

  it("passes a class and other attributes to the row", () => {
    render(
      <ResourceList label="Clusters">
        <ResourceRow
          visual="meter"
          title="eval-runner"
          subtitle="Steady"
          share="11%"
          cost="$868.11"
          percent={11}
          className="bg-accent"
          id="row-eval"
        />
      </ResourceList>,
    );

    const row = screen.getByRole("row");
    expect(row).toHaveClass("bg-accent");
    expect(row).toHaveAttribute("id", "row-eval");
    expect(row).not.toHaveAttribute("percent");
    expect(row).not.toHaveAttribute("visual");
  });
});
