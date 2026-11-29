import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef } from "react";

import { ChartFrame, describePoint, type ChartPointWords } from "./chart-frame";
import { useActivePoint } from "./use-active-point";

const days: ChartPointWords[] = [
  { when: "Mon 01", value: "$100.00", detail: "0.3× the daily pace" },
  { when: "Tue 02", value: "$200.00", detail: "0.6× the daily pace" },
  { when: "Wed 03", value: "$300.00" },
];

/** A stand-in chart: three points, each 100px wide. */
function Harness({ points = days }: { points?: ChartPointWords[] }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const active = useActivePoint({
    count: points.length,
    width: 300,
    indexAt: (x) => (x >= 0 && x < points.length * 100 ? Math.floor(x / 100) : null),
    describe: (index) => {
      const row = points[index];
      return row ? describePoint(row) : "";
    },
  });

  return (
    <ChartFrame
      label="Daily spend"
      summary="Spend rose from $100 to $300 over three days."
      points={points}
      active={active}
      anchor={active.index === null ? null : { left: active.index * 100, right: 100, y: 20 }}
      tooltipGap={8}
      frameRef={frameRef}
    >
      <div>drawing</div>
    </ChartFrame>
  );
}

function tooltip(): HTMLElement | null {
  return document.querySelector("[data-slot=chart-tooltip]");
}

function live(): HTMLElement | null {
  return document.querySelector("[data-slot=chart-frame-live]");
}

describe("describePoint", () => {
  it("joins when, value and detail into one sentence", () => {
    expect(describePoint({ when: "Mon 01", value: "$100.00", detail: "Under pace" })).toBe(
      "Mon 01: $100.00, Under pace",
    );
    expect(describePoint({ when: "Mon 01", value: "$100.00" })).toBe("Mon 01: $100.00");
  });
});

describe("ChartFrame", () => {
  it("is one image named by its label and described by its summary", () => {
    render(<Harness />);

    const image = screen.getByRole("img", { name: "Daily spend" });
    expect(image).toHaveAccessibleDescription("Spend rose from $100 to $300 over three days.");
  });

  it("gives every point as a row of a hidden table captioned with the label", () => {
    render(<Harness />);

    const table = screen.getByRole("table", { name: "Daily spend" });
    expect(table.parentElement).toHaveClass("sr-only");
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(3);
    expect(within(table).getByRole("rowheader", { name: "Tue 02" })).toBeInTheDocument();
    expect(rows[1]).toHaveTextContent("Tue 02$200.000.6× the daily pace");
  });

  it("leaves the detail column out when no point has a detail", () => {
    render(<Harness points={[{ when: "Mon 01", value: "$100.00" }]} />);

    expect(screen.getAllByRole("cell")).toHaveLength(1);
  });

  it("has no table when there are no points", () => {
    render(<Harness points={[]} />);

    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Daily spend" })).toBeInTheDocument();
  });

  it("is one Tab stop with the kit focus ring", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.tab();

    const image = screen.getByRole("img");
    expect(image).toHaveFocus();
    expect(image).toHaveClass("focus-visible:ring-focus", "focus-visible:ring-ring/55");
    await user.tab();
    expect(document.body).toHaveFocus();
  });

  it("shows no tooltip until a point is inspected", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.tab();

    expect(tooltip()).toBeNull();
    expect(live()).toBeEmptyDOMElement();
  });

  it("shows the tooltip for the point under the pointer, without announcing it", () => {
    render(<Harness />);

    fireEvent.pointerMove(screen.getByRole("img"), { clientX: 150 });

    expect(tooltip()).toHaveTextContent("Tue 02$200.000.6× the daily pace");
    expect(live()).toBeEmptyDOMElement();
  });

  it("shows the tooltip on a tap as well", () => {
    render(<Harness />);

    fireEvent.pointerDown(screen.getByRole("img"), { clientX: 250 });

    expect(tooltip()).toHaveTextContent("Wed 03$300.00");
  });

  it("hides the tooltip when the pointer leaves or points at nothing", () => {
    render(<Harness />);
    const image = screen.getByRole("img");

    fireEvent.pointerMove(image, { clientX: 150 });
    fireEvent.pointerMove(image, { clientX: 900 });
    expect(tooltip()).toBeNull();

    fireEvent.pointerMove(image, { clientX: 150 });
    fireEvent.pointerLeave(image);
    expect(tooltip()).toBeNull();
  });

  it("places the tooltip beside the anchor and fades it in, unless motion is reduced", () => {
    render(<Harness />);

    fireEvent.pointerMove(screen.getByRole("img"), { clientX: 150 });

    // Nothing has a size in the simulated browser, so the right never has
    // room: the tooltip lands 8px left of the anchor at 100.
    expect(tooltip()).toHaveStyle({ left: "92px", top: "0px" });
    expect(tooltip()).toHaveAttribute("data-side", "left");
    expect(tooltip()).toHaveClass("absolute", "animate-fade-in", "motion-reduce:animate-none");
    expect(tooltip()).not.toHaveClass("invisible");
  });

  it("walks the points with the arrow keys and says each one once", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.tab();

    await user.keyboard("{ArrowRight}");
    expect(live()).toHaveTextContent("Mon 01: $100.00, 0.3× the daily pace");
    expect(tooltip()).toHaveTextContent("Mon 01");

    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(live()).toHaveTextContent("Wed 03: $300.00");

    await user.keyboard("{ArrowLeft}");
    expect(live()).toHaveTextContent("Tue 02: $200.00, 0.6× the daily pace");
  });

  it("starts at the last point when Left is pressed first", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.tab();

    await user.keyboard("{ArrowLeft}");

    expect(tooltip()).toHaveTextContent("Wed 03");
  });

  it("stops at the ends instead of wrapping around", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.tab();

    await user.keyboard("{End}{ArrowRight}");
    expect(tooltip()).toHaveTextContent("Wed 03");

    await user.keyboard("{Home}{ArrowLeft}");
    expect(tooltip()).toHaveTextContent("Mon 01");
  });

  it("jumps to the ends with Home and End", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.tab();

    await user.keyboard("{End}");
    expect(live()).toHaveTextContent("Wed 03: $300.00");

    await user.keyboard("{Home}");
    expect(live()).toHaveTextContent("Mon 01: $100.00");
  });

  it("hides the tooltip and falls silent on Escape", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.tab();

    await user.keyboard("{End}{Escape}");

    expect(tooltip()).toBeNull();
    expect(live()).toBeEmptyDOMElement();
    expect(screen.getByRole("img")).toHaveFocus();
  });

  it("hides the tooltip when focus leaves the chart", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.tab();
    await user.keyboard("{End}");

    await user.tab();

    expect(tooltip()).toBeNull();
  });

  it("keeps a point chosen by keyboard when the pointer leaves", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.tab();
    await user.keyboard("{Home}");

    fireEvent.pointerLeave(screen.getByRole("img"));

    expect(tooltip()).toHaveTextContent("Mon 01");
  });

  it("ignores other keys and does nothing with no points", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Harness />);
    await user.tab();
    await user.keyboard("{ArrowDown}a{Enter}");
    expect(tooltip()).toBeNull();
    unmount();

    render(<Harness points={[]} />);
    await user.tab();
    await user.keyboard("{ArrowRight}{End}");
    expect(tooltip()).toBeNull();
  });

  it("is a polite live region that is read as a whole", () => {
    render(<Harness />);

    expect(live()).toHaveAttribute("aria-live", "polite");
    expect(live()).toHaveAttribute("aria-atomic", "true");
    expect(live()).toHaveClass("sr-only");
  });

  it("passes a class to its outer element", () => {
    const frameRef = { current: null };
    render(
      <ChartFrame
        label="Daily spend"
        summary="Nothing yet."
        points={[]}
        active={{
          index: null,
          announcement: "",
          handlers: {
            onPointerMove: () => {},
            onPointerDown: () => {},
            onPointerLeave: () => {},
            onKeyDown: () => {},
            onBlur: () => {},
          },
        }}
        anchor={null}
        tooltipGap={8}
        frameRef={frameRef}
        className="mt-6"
        data-testid="frame"
      >
        <div>drawing</div>
      </ChartFrame>,
    );

    expect(screen.getByTestId("frame")).toHaveClass("mt-6", "w-full");
  });
});
