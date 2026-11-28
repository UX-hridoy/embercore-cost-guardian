import { placeTooltip } from "./tooltip-placement";

const box = { width: 504, height: 190 };

describe("placeTooltip", () => {
  it("goes to the right of the mark, as board 06.2 draws the Spend Chart", () => {
    const placement = placeTooltip({
      anchor: { left: 315, right: 333, y: 52 },
      gap: 8,
      tooltip: { width: 138, height: 82 },
      box,
    });

    expect(placement).toEqual({ left: 341, top: 11, side: "right" });
  });

  it("goes to the left when the right has no room, as board 06.2 draws the Idle Timeline", () => {
    const placement = placeTooltip({
      anchor: { left: 380, right: 380, y: 78 },
      gap: 12,
      tooltip: { width: 152, height: 82 },
      box: { width: 504, height: 180 },
    });

    expect(placement).toEqual({ left: 216, top: 37, side: "left" });
  });

  it("still fits on the right when it ends exactly at the edge", () => {
    const placement = placeTooltip({
      anchor: { left: 350, right: 354, y: 60 },
      gap: 12,
      tooltip: { width: 138, height: 82 },
      box,
    });

    expect(placement.side).toBe("right");
    expect(placement.left + 138).toBe(504);
  });

  it("stays inside the top and the bottom of the chart", () => {
    const tooltip = { width: 100, height: 82 };

    expect(placeTooltip({ anchor: { left: 10, right: 20, y: 5 }, gap: 8, tooltip, box }).top).toBe(
      0,
    );
    expect(
      placeTooltip({ anchor: { left: 10, right: 20, y: 185 }, gap: 8, tooltip, box }).top,
    ).toBe(108);
  });

  it("lies over the mark, inside the chart, when neither side has room", () => {
    const placement = placeTooltip({
      anchor: { left: 60, right: 70, y: 50 },
      gap: 8,
      tooltip: { width: 100, height: 82 },
      box: { width: 120, height: 190 },
    });

    expect(placement).toEqual({ left: 20, top: 9, side: "over" });
  });

  it("starts at the left edge when the tooltip is wider than the chart", () => {
    const placement = placeTooltip({
      anchor: { left: 30, right: 40, y: 50 },
      gap: 8,
      tooltip: { width: 200, height: 300 },
      box: { width: 120, height: 190 },
    });

    expect(placement).toEqual({ left: 0, top: 0, side: "over" });
  });

  it("treats measurements that are not numbers as 0 and never returns NaN", () => {
    const placement = placeTooltip({
      anchor: { left: Number.NaN, right: Number.NaN, y: Number.NaN },
      gap: Number.NaN,
      tooltip: { width: Number.NaN, height: Number.POSITIVE_INFINITY },
      box: { width: Number.NaN, height: Number.NaN },
    });

    expect(placement).toEqual({ left: 0, top: 0, side: "right" });
  });
});
