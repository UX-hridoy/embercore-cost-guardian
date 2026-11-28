import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { IdleTimelineChart, type IdleTimelinePoint } from "./idle-timeline-chart";

/** Four readings, one per quarter of a window from 0 to 100: two busy, two idle. */
const points: IdleTimelinePoint[] = [
  { time: 0, value: 100, when: "Sat 08:00", valueText: "GPU use 100%", detail: "Billed $8.97" },
  { time: 25, value: 100, when: "Sat 20:00", valueText: "GPU use 100%", detail: "Billed $8.97" },
  { time: 50, value: 0, when: "Sun 08:00", valueText: "GPU use 0%", detail: "Billed $8.97" },
  { time: 75, value: 0, when: "Sun 20:00", valueText: "GPU use 0%", detail: "Billed $8.97" },
];

const base = {
  points,
  start: 0,
  end: 100,
  startLabel: "Sat 08:00",
  endLabel: "Now",
  label: "GPU use, last 48 hours",
  summary: "Busy until Sunday 08:00, idle for 24 hours since.",
};

const idle = {
  ...base,
  idleSince: 50,
  markerLabel: "Job ended · Sun 08:00",
  idleLabel: "Idle and billed · 24 h",
};

function slot(name: string): Element | null {
  return document.querySelector(`[data-slot=idle-timeline-${name}]`);
}

describe("IdleTimelineChart", () => {
  it("is one image named by its label and described by its summary", () => {
    render(<IdleTimelineChart {...idle} />);

    expect(screen.getByRole("img", { name: "GPU use, last 48 hours" })).toHaveAccessibleDescription(
      "Busy until Sunday 08:00, idle for 24 hours since.",
    );
  });

  it("hides the whole drawing, labels included, from screen readers", () => {
    render(<IdleTimelineChart {...idle} />);

    expect(slot("plot")?.parentElement).toHaveAttribute("aria-hidden", "true");
    expect(slot("axis")?.parentElement).toHaveAttribute("aria-hidden", "true");
  });

  it("gives every reading as a row of a hidden table, oldest first", () => {
    render(<IdleTimelineChart {...idle} points={[...points].reverse()} />);

    const rows = within(screen.getByRole("table", { name: "GPU use, last 48 hours" })).getAllByRole(
      "row",
    );
    expect(rows.map((row) => row.textContent)).toEqual([
      "Sat 08:00GPU use 100%Billed $8.97",
      "Sat 20:00GPU use 100%Billed $8.97",
      "Sun 08:00GPU use 0%Billed $8.97",
      "Sun 20:00GPU use 0%Billed $8.97",
    ]);
  });

  it("is drawn in pixels at the designed size until its width is known", () => {
    render(<IdleTimelineChart {...idle} />);

    const drawing = slot("plot")?.querySelector("svg");
    expect(drawing).toHaveAttribute("viewBox", "0 0 504 156");
    expect(drawing).toHaveAttribute("preserveAspectRatio", "none");
    expect(slot("plot")).toHaveClass("h-39");
  });

  it("draws work ticks dim and idle ticks in ember, 4px wide", () => {
    render(<IdleTimelineChart {...idle} />);

    expect(slot("work")).toHaveAttribute("d", "M2 156V16M128 156V16");
    expect(slot("work")).toHaveClass("stroke-data-muted", "stroke-4");
    expect(slot("idle")).toHaveAttribute("d", "M254 156V152M380 156V152");
    expect(slot("idle")).toHaveClass("stroke-money-wasted", "stroke-4");
    expect(slot("now")).toBeNull();
  });

  it("stands a dashed marker where the resource went idle, with both labels beside it", () => {
    render(<IdleTimelineChart {...idle} />);

    expect(slot("chart")).toHaveAttribute("data-state", "idle");
    expect(slot("marker")).toHaveAttribute("d", "M252.5 0V156");
    expect(slot("marker")).toHaveAttribute("stroke-dasharray", "3 3");
    expect(slot("marker")).toHaveClass("stroke-muted-foreground");
    expect(slot("marker-label")).toHaveTextContent("Job ended · Sun 08:00");
    expect(slot("marker-label")).toHaveStyle({ left: "262px" });
    expect(slot("marker-label")).toHaveClass("text-label-caps", "text-muted-foreground");
    expect(slot("idle-label")).toHaveTextContent("Idle and billed · 24 h");
    expect(slot("idle-label")).toHaveStyle({ left: "262px", top: "126px" });
    expect(slot("idle-label")).toHaveClass("text-label-caps", "text-money-wasted");
    expect(slot("idle-label")).not.toHaveClass("invisible");
  });

  it("draws a busy resource without a marker and its latest readings brighter", () => {
    render(<IdleTimelineChart {...base} markerLabel="Job ended" idleLabel="Idle and billed" />);

    expect(slot("chart")).toHaveAttribute("data-state", "busy");
    expect(slot("marker")).toBeNull();
    expect(slot("marker-label")).toBeNull();
    expect(slot("idle-label")).toBeNull();
    expect(slot("work")).toBeNull();
    expect(slot("now")).toHaveClass("stroke-data-primary");
  });

  it("shows the two axis labels, the later one brighter", () => {
    render(<IdleTimelineChart {...idle} />);

    const [start, end] = Array.from(slot("axis")?.children ?? []);
    expect(slot("axis")).toHaveClass("text-axis", "uppercase");
    expect(start).toHaveTextContent("Sat 08:00");
    expect(start).toHaveClass("text-muted-foreground");
    expect(end).toHaveTextContent("Now");
    expect(end).toHaveClass("text-foreground");
  });

  it("draws the empty plot for no readings", () => {
    render(<IdleTimelineChart {...base} points={[]} summary="No readings yet." />);

    expect(screen.getByRole("img")).toHaveAccessibleDescription("No readings yet.");
    expect(slot("baseline")).toHaveAttribute("d", "M0 155.5H504");
    expect(slot("baseline")).toHaveClass("stroke-border");
    expect(slot("work")).toBeNull();
    expect(slot("now")).toBeNull();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("leaves a gap for a missing reading and still lets it be inspected", async () => {
    const user = userEvent.setup();
    const withGap = points.map((point, index) =>
      index === 1 ? { ...point, value: null, valueText: "No reading", detail: undefined } : point,
    );
    render(<IdleTimelineChart {...idle} points={withGap} />);

    expect(slot("work")).toHaveAttribute("d", "M2 156V16");
    await user.tab();
    await user.keyboard("{Home}{ArrowRight}");
    expect(document.querySelector("[data-slot=chart-tooltip]")).toHaveTextContent(
      "Sat 20:00No reading",
    );
  });

  it("shows the hover line and the tooltip for the reading under the pointer", () => {
    render(<IdleTimelineChart {...idle} />);

    fireEvent.pointerMove(screen.getByRole("img"), { clientX: 300 });

    expect(slot("hover")).toHaveAttribute("d", "M254 0V156");
    expect(slot("hover")).toHaveClass("stroke-foreground/35");
    expect(document.querySelector("[data-slot=chart-tooltip]")).toHaveTextContent(
      "Sun 08:00GPU use 0%Billed $8.97",
    );
  });

  it("moves between readings from the keyboard and announces each", async () => {
    const user = userEvent.setup();
    render(<IdleTimelineChart {...idle} />);

    await user.tab();
    await user.keyboard("{End}");

    expect(slot("hover")).toHaveAttribute("d", "M380 0V156");
    expect(document.querySelector("[data-slot=chart-frame-live]")).toHaveTextContent(
      "Sun 20:00: GPU use 0%, Billed $8.97",
    );

    await user.keyboard("{Escape}");
    expect(slot("hover")).toBeNull();
  });

  it("uses `max` as the top of the scale", () => {
    render(<IdleTimelineChart {...base} points={points.slice(0, 1)} max={200} />);

    expect(slot("now")).toHaveAttribute("d", "M2 156V84");
  });

  it("passes a class and other attributes to its outer element", () => {
    render(<IdleTimelineChart {...idle} className="mt-6" data-testid="chart" />);

    const chart = screen.getByTestId("chart");
    expect(chart).toHaveClass("mt-6", "w-full");
    expect(chart).toHaveAttribute("data-slot", "idle-timeline-chart");
  });
});
