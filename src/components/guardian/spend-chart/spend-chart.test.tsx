import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { SpendChart, type SpendChartDay } from "./spend-chart";

/** A four day period: two past days, today, and one forecast day. */
const days: SpendChartDay[] = [
  { kind: "past", amount: 100, when: "Sat 21 Nov", valueText: "$100.00", detail: "1.0× the pace" },
  { kind: "past", amount: 50, when: "Sun 22 Nov", valueText: "$50.00", detail: "0.5× the pace" },
  { kind: "today", amount: 200, when: "Mon 23 Nov", valueText: "$200.00", detail: "2.0× the pace" },
  { kind: "forecast", amount: 200, when: "Tue 24 Nov", valueText: "Around $200.00" },
];

const base = {
  days,
  pace: { amount: 100, label: "Budget pace · $100.00 / day" },
  forecastLabel: "Forecast",
  axis: [
    { day: 1, label: "21" },
    { day: 3, label: "23" },
    { day: 4, label: "24" },
  ],
  label: "Daily spend, 21 to 24 November",
  summary: "$350 of $400 is spent. At the current rate the budget runs out around Tuesday.",
};

function slot(name: string): Element | null {
  return document.querySelector(`[data-slot=spend-chart-${name}]`);
}

function bars(): Element[] {
  return Array.from(document.querySelectorAll("[data-slot=spend-chart-bar]"));
}

describe("SpendChart", () => {
  it("is one image named by its label and described by its summary", () => {
    render(<SpendChart {...base} />);

    expect(
      screen.getByRole("img", { name: "Daily spend, 21 to 24 November" }),
    ).toHaveAccessibleDescription(
      "$350 of $400 is spent. At the current rate the budget runs out around Tuesday.",
    );
  });

  it("hides the whole drawing, labels included, from screen readers", () => {
    render(<SpendChart {...base} />);

    expect(slot("plot")?.parentElement).toHaveAttribute("aria-hidden", "true");
    expect(slot("axis")?.parentElement).toHaveAttribute("aria-hidden", "true");
  });

  it("gives every day as a row of a hidden table", () => {
    render(<SpendChart {...base} />);

    const rows = within(
      screen.getByRole("table", { name: "Daily spend, 21 to 24 November" }),
    ).getAllByRole("row");
    expect(rows.map((row) => row.textContent)).toEqual([
      "Sat 21 Nov$100.001.0× the pace",
      "Sun 22 Nov$50.000.5× the pace",
      "Mon 23 Nov$200.002.0× the pace",
      "Tue 24 NovAround $200.00",
    ]);
  });

  it("is drawn in pixels at the designed size until its width is known", () => {
    render(<SpendChart {...base} />);

    const drawing = slot("plot")?.querySelector("svg");
    expect(drawing).toHaveAttribute("viewBox", "0 0 504 166");
    expect(drawing).toHaveAttribute("preserveAspectRatio", "none");
    expect(slot("plot")).toHaveClass("h-41.5");
  });

  it("fills past days dim and today bright", () => {
    render(<SpendChart {...base} />);

    const [first, second, today] = bars();
    expect(first).toHaveAttribute("data-kind", "past");
    expect(first).toHaveClass("fill-data-muted");
    expect(first).toHaveAttribute("height", "73");
    expect(second).toHaveAttribute("height", "36.5");
    expect(today).toHaveAttribute("data-kind", "today");
    expect(today).toHaveClass("fill-data-primary");
    expect(today).toHaveAttribute("height", "146");
    expect(today).toHaveAttribute("rx", "2");
  });

  it("draws a forecast day as a dashed outline, never a filled bar", () => {
    render(<SpendChart {...base} />);

    const forecast = bars()[3];
    expect(forecast).toHaveAttribute("data-kind", "forecast");
    expect(forecast).toHaveAttribute("stroke-dasharray", "2 3");
    expect(forecast).toHaveClass("stroke-data-muted");
    expect(forecast).not.toHaveClass("fill-data-muted");
    // The outline sits half a pixel inside the bar's box, so it is not wider than a filled bar.
    expect(forecast).toHaveAttribute("x", "378");
    expect(forecast).toHaveAttribute("y", "20.5");
    expect(forecast).toHaveAttribute("height", "145");
    expect(slot("forecast-label")).toHaveTextContent("Forecast");
    expect(slot("forecast-label")).toHaveStyle({ left: "377.5px", top: "0px" });
  });

  it("draws the dashed pace line with its label above it", () => {
    render(<SpendChart {...base} />);

    expect(slot("pace")).toHaveAttribute("d", "M0 93H504");
    expect(slot("pace")).toHaveAttribute("stroke-dasharray", "3 4");
    expect(slot("pace")).toHaveClass("stroke-muted-foreground");
    expect(slot("pace-label")).toHaveTextContent("Budget pace · $100.00 / day");
    expect(slot("pace-label")).toHaveStyle({ top: "73.5px" });
    expect(slot("pace-label")).toHaveClass("text-axis", "text-muted-foreground", "uppercase");
  });

  it("draws no pace line and no forecast label without a budget", () => {
    render(
      <SpendChart
        {...base}
        days={days.slice(0, 3)}
        periodDays={4}
        pace={undefined}
        forecastLabel={undefined}
      />,
    );

    expect(slot("pace")).toBeNull();
    expect(slot("pace-label")).toBeNull();
    expect(slot("forecast-label")).toBeNull();
    expect(bars()).toHaveLength(3);
  });

  it("puts each axis label under its day, also an empty one, and today's brighter", () => {
    render(<SpendChart {...base} days={days.slice(0, 3)} periodDays={4} />);

    const labels = Array.from(document.querySelectorAll("[data-slot=spend-chart-axis-label]"));
    expect(labels.map((label) => label.textContent)).toEqual(["21", "23", "24"]);
    expect(labels[0]).toHaveStyle({ left: "4px" });
    expect(labels[0]).toHaveClass("text-muted-foreground");
    expect(labels[1]).toHaveStyle({ left: "253px" });
    expect(labels[1]).toHaveClass("text-foreground");
    expect(labels[2]).toHaveStyle({ left: "377.5px" });
  });

  it("leaves out an axis label for a day the period does not have", () => {
    render(<SpendChart {...base} axis={[{ day: 9, label: "29" }]} />);

    expect(document.querySelector("[data-slot=spend-chart-axis-label]")).toBeNull();
  });

  it("draws the empty plot for no days", () => {
    render(<SpendChart {...base} days={[]} periodDays={4} summary="No spend recorded yet." />);

    expect(screen.getByRole("img")).toHaveAccessibleDescription("No spend recorded yet.");
    expect(bars()).toHaveLength(0);
    expect(slot("pace")).not.toBeNull();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("leaves the slot of a day without a figure empty and still lets it be inspected", () => {
    const withGap = days.map((day, index) =>
      index === 1 ? { ...day, amount: null, valueText: "No reading", detail: undefined } : day,
    );
    render(<SpendChart {...base} days={withGap} />);

    expect(bars()).toHaveLength(3);
    fireEvent.pointerMove(screen.getByRole("img"), { clientX: 140 });
    expect(document.querySelector("[data-slot=chart-tooltip]")).toHaveTextContent(
      "Sun 22 NovNo reading",
    );
  });

  it("draws nothing past the end of the period", () => {
    render(<SpendChart {...base} periodDays={3} />);

    expect(bars()).toHaveLength(3);
    expect(screen.getAllByRole("row")).toHaveLength(3);
  });

  it("highlights the column of the day under the pointer and shows its tooltip", () => {
    render(<SpendChart {...base} />);

    fireEvent.pointerMove(screen.getByRole("img"), { clientX: 300 });

    expect(slot("hover")).toHaveAttribute("x", "249");
    expect(slot("hover")).toHaveAttribute("width", "83");
    expect(slot("hover")).toHaveAttribute("height", "166");
    expect(slot("hover")).toHaveAttribute("rx", "4");
    expect(slot("hover")).toHaveClass("fill-data-primary/16");
    expect(document.querySelector("[data-slot=chart-tooltip]")).toHaveTextContent(
      "Mon 23 Nov$200.002.0× the pace",
    );
  });

  it("shows nothing over the empty rest of the period", () => {
    render(<SpendChart {...base} days={days.slice(0, 2)} periodDays={4} />);

    fireEvent.pointerMove(screen.getByRole("img"), { clientX: 450 });

    expect(slot("hover")).toBeNull();
    expect(document.querySelector("[data-slot=chart-tooltip]")).toBeNull();
  });

  it("moves between days from the keyboard and announces each", async () => {
    const user = userEvent.setup();
    render(<SpendChart {...base} />);

    await user.tab();
    await user.keyboard("{End}");

    expect(slot("hover")).toHaveAttribute("x", "373.5");
    expect(document.querySelector("[data-slot=chart-frame-live]")).toHaveTextContent(
      "Tue 24 Nov: Around $200.00",
    );

    await user.keyboard("{ArrowLeft}");
    expect(document.querySelector("[data-slot=chart-frame-live]")).toHaveTextContent(
      "Mon 23 Nov: $200.00, 2.0× the pace",
    );

    await user.keyboard("{Escape}");
    expect(slot("hover")).toBeNull();
  });

  it("passes a class and other attributes to its outer element", () => {
    render(<SpendChart {...base} className="mt-6" data-testid="chart" />);

    const chart = screen.getByTestId("chart");
    expect(chart).toHaveClass("mt-6", "w-full");
    expect(chart).toHaveAttribute("data-slot", "spend-chart");
  });
});
