import { render, screen } from "@testing-library/react";

import { Confidence } from "./confidence";

/** The ticks of the one meter on the page, and how many are filled. */
function ticks(container: HTMLElement) {
  const all = [...container.querySelectorAll("[data-slot=confidence-ticks] > span")];
  return {
    total: all.length,
    filled: all.filter((tick) => tick.getAttribute("data-filled") === "true").length,
  };
}

describe("Confidence", () => {
  it("shows the level as a word", () => {
    render(<Confidence signals={5} label="High" />);

    expect(screen.getByText("High")).toBeInTheDocument();
  });

  it("reads the word and then the count, as plain text", () => {
    const { container } = render(<Confidence signals={5} label="High" />);

    expect(container).toHaveTextContent(/^High, 5 of 5 signals$/);
  });

  it("never mentions a percentage", () => {
    const { container } = render(<Confidence signals={3} label="Medium" />);

    expect(container).not.toHaveTextContent("%");
    expect(container.querySelector("[aria-valuenow]")).toBeNull();
  });

  it.each([5, 4, 3, 2, 1])("fills %i of five ticks", (signals) => {
    const { container } = render(<Confidence signals={signals} label="Level" />);

    expect(ticks(container)).toEqual({ total: 5, filled: signals });
    expect(container).toHaveTextContent(`Level, ${signals} of 5 signals`);
  });

  it("fills ticks with the data color and leaves the rest as track", () => {
    const { container } = render(<Confidence signals={1} label="Low" />);

    const all = container.querySelectorAll("[data-slot=confidence-ticks] > span");
    expect(all[0]).toHaveClass("bg-data-primary");
    expect(all[1]).toHaveClass("bg-data-track");
  });

  it.each([
    ["a count below 0", -2, 0],
    ["a count above the total", 9, 5],
    ["a fraction", 3.6, 4],
    ["something that is not a number", Number.NaN, 0],
  ])("brings %s into range", (_name, signals, expected) => {
    const { container } = render(<Confidence signals={signals} label="Level" />);

    expect(ticks(container)).toEqual({ total: 5, filled: expected });
    expect(container).toHaveTextContent(`Level, ${expected} of 5 signals`);
  });

  it("hides the ticks from screen readers", () => {
    const { container } = render(<Confidence signals={5} label="High" />);

    expect(container.querySelector("[data-slot=confidence-ticks]")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("lets a caller add a class name", () => {
    const { container } = render(<Confidence signals={5} label="High" className="ml-2" />);

    expect(container.querySelector("[data-slot=confidence]")).toHaveClass("ml-2");
  });
});
