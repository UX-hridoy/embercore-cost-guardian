import { render, screen, within } from "@testing-library/react";

import {
  EvidenceList,
  EvidenceListHeader,
  EvidenceRow,
  evidenceColumns,
  type EvidenceRowProps,
} from "./evidence-row";

const dropped = [88, 92, 85, 90, 94, 87, 91, 89, 93, 6, 4, 5, 3, 4, 4, 5, 4, 4];

function slot(row: HTMLElement, name: string): HTMLElement {
  const element = row.querySelector<HTMLElement>(`[data-slot=${name}]`);
  if (!element) throw new Error(`The row has no ${name}`);
  return element;
}

function renderRow(props: Partial<EvidenceRowProps> = {}) {
  render(
    <EvidenceList label="Signals checked">
      <EvidenceListHeader signal="Signal" trend="48 h" now="Now" rule="Idle when" />
      <EvidenceRow
        state="idle"
        signal="GPU use"
        now="4%"
        rule="under 10%"
        values={dropped}
        max={100}
        {...props}
      />
    </EvidenceList>,
  );
  const [header, row] = screen.getAllByRole("row");
  if (!header || !row) throw new Error("The list is missing a row");
  return { header, row };
}

describe("EvidenceList", () => {
  it("is a named table with a heading for every column", () => {
    const { header } = renderRow();

    expect(screen.getByRole("table", { name: "Signals checked" })).toBeInTheDocument();
    expect(
      within(header)
        .getAllByRole("columnheader")
        .map((heading) => heading.textContent),
    ).toEqual(["Signal", "48 h", "Now", "Idle when"]);
  });

  it("is framed with the border outline and 8px corners", () => {
    renderRow();

    expect(screen.getByRole("table")).toHaveClass(
      "border",
      "border-border",
      "rounded-md",
      "overflow-hidden",
    );
  });

  it("uses one column definition for the header and the rows", () => {
    const { header, row } = renderRow();

    expect(header).toHaveClass(...evidenceColumns.split(" "));
    expect(row).toHaveClass(...evidenceColumns.split(" "));
  });

  it("draws the header on the muted fill in the main text color", () => {
    const { header } = renderRow();

    expect(header).toHaveClass("bg-muted", "text-label-caps", "text-foreground", "h-9");
  });
});

describe("EvidenceRow", () => {
  it("reads as the signal's name followed by its cells", () => {
    const { row } = renderRow();

    expect(within(row).getByRole("rowheader")).toHaveTextContent("GPU use");
    expect(
      within(row)
        .getAllByRole("cell")
        .map((cell) => cell.textContent),
    ).toEqual(["", "4%", "Meets the idle rule: under 10%"]);
  });

  it("marks a met rule with a check and says so in words", () => {
    const { row } = renderRow();

    expect(row).toHaveAttribute("data-state", "idle");
    expect(row.querySelector("svg.lucide-check")).toHaveClass("text-status-success", "size-3");
    expect(row.querySelector("svg.lucide-check")).toHaveAttribute("aria-hidden", "true");
    expect(slot(row, "evidence-row-result")).toHaveTextContent("Meets the idle rule:");
    expect(slot(row, "evidence-row-result")).toHaveClass("sr-only");
    expect(slot(row, "evidence-row-now").parentElement).toHaveClass("text-foreground");
  });

  it("marks the signal that disagrees with an amber warning icon and value", () => {
    const { row } = renderRow({ state: "not-idle", signal: "Network", now: "4.2 MB/s" });

    expect(row.querySelector("svg.lucide-triangle-alert")).toHaveClass("size-3.5");
    expect(slot(row, "evidence-row-now").parentElement).toHaveClass("text-status-warning");
    expect(row.querySelector("svg.lucide-check")).toBeNull();
    expect(slot(row, "evidence-row-result")).toHaveTextContent("Does not meet the idle rule:");
  });

  it("leaves a busy signal plain, and still says the result in words", () => {
    const { row } = renderRow({ state: "busy", signal: "CPU", now: "74%", rule: "under 5%" });

    expect(row.querySelector("svg.lucide-check")).toBeNull();
    expect(row.querySelector("svg.lucide-triangle-alert")).toBeNull();
    expect(slot(row, "evidence-row-now").parentElement).toHaveClass("text-foreground");
    expect(slot(row, "evidence-row-result")).toHaveTextContent("Does not meet the idle rule:");
  });

  it("greys the value of a signal that cannot be read, and draws no trend", () => {
    const { row } = renderRow({
      state: "unavailable",
      signal: "Last activity",
      now: "Unavailable",
      rule: "needs the helper",
    });

    expect(slot(row, "evidence-row-now").parentElement).toHaveClass("text-muted-foreground");
    expect(row.querySelector("[data-slot=signal-sparkline]")).toBeNull();
    expect(slot(row, "evidence-row-result")).toHaveTextContent("Could not be checked:");
  });

  it.each([
    ["idle", "dropped"],
    ["not-idle", "steady"],
    ["busy", "steady"],
  ] as const)("draws the %s trend as %s, hidden from screen readers", (state, trend) => {
    const { row } = renderRow({ state });

    const sparkline = slot(row, "signal-sparkline");
    expect(sparkline).toHaveAttribute("data-trend", trend);
    expect(sparkline).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("leaves the trend cell empty when there are no readings", () => {
    const { row } = renderRow({ signal: "Last activity", now: "24 h ago", values: undefined });

    expect(slot(row, "evidence-row-trend")).toBeEmptyDOMElement();
    expect(within(row).getAllByRole("cell")).toHaveLength(3);
  });

  it("keeps every text on one line", () => {
    const { row } = renderRow();

    expect(row).toHaveClass("h-11");
    for (const name of ["evidence-row-signal", "evidence-row-now", "evidence-row-rule"]) {
      expect(slot(row, name)).toHaveClass("truncate");
    }
  });

  it("has a line below, removed on the last row by its position", () => {
    const { row } = renderRow();

    expect(row).toHaveClass("border-b", "border-border-subtle", "last:border-b-0");
  });

  it("is not a control: nothing in a row is a Tab stop", () => {
    const { row } = renderRow();

    expect(row).not.toHaveAttribute("tabindex");
    expect(row.querySelector("[tabindex],button,a")).toBeNull();
  });

  it("passes a class to the row", () => {
    const { row } = renderRow({ className: "bg-accent" });

    expect(row).toHaveClass("bg-accent");
  });
});
