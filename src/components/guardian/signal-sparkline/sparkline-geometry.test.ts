import { sparklineGeometry } from "./sparkline-geometry";

describe("sparklineGeometry", () => {
  it("draws one upright tick per reading, 4 units apart", () => {
    const { width, height, before, after } = sparklineGeometry([100, 100, 0, 0]);

    expect(width).toBe(16);
    expect(height).toBe(16);
    expect(before).toBe("M1 16V2M5 16V2");
    expect(after).toBe("M9 16V14M13 16V14");
  });

  it("is 72 units wide for the 18 readings of the Figma drawing", () => {
    const values = Array.from({ length: 18 }, () => 50);

    expect(sparklineGeometry(values).width).toBe(72);
  });

  it("makes a tick 2 units tall at zero and 14 at the top of the scale", () => {
    const { after } = sparklineGeometry([0, 50, 100], { max: 100, splitAt: 0 });

    expect(after).toBe("M1 16V14M5 16V8M9 16V2");
  });

  it("uses the largest reading as the top of the scale when none is given", () => {
    const { after } = sparklineGeometry([2, 4], { splitAt: 0 });

    expect(after).toBe("M1 16V8M5 16V2");
  });

  it("draws equal readings level, without dividing by zero", () => {
    expect(sparklineGeometry([7, 7, 7, 7]).before).toBe("M1 16V2M5 16V2");
    expect(sparklineGeometry([0, 0, 0, 0]).before).toBe("M1 16V14M5 16V14");
    expect(sparklineGeometry([4, 4], { max: 100 }).after).toBe("M5 16V13.52");
  });

  it("returns empty paths for no readings and still has a size", () => {
    expect(sparklineGeometry([])).toEqual({ width: 4, height: 16, before: "", after: "" });
  });

  it("draws a single reading as one bright tick", () => {
    expect(sparklineGeometry([12])).toEqual({
      width: 4,
      height: 16,
      before: "",
      after: "M1 16V2",
    });
  });

  it("counts a negative reading as 0", () => {
    const { after } = sparklineGeometry([-5, 10], { splitAt: 0 });

    expect(after).toBe("M1 16V14M5 16V2");
  });

  it("counts a reading above the top of the scale as the top", () => {
    const { after } = sparklineGeometry([250], { max: 100 });

    expect(after).toBe("M1 16V2");
  });

  it("leaves a gap for a reading that is not a finite number", () => {
    const { width, after } = sparklineGeometry([10, Number.NaN, Number.POSITIVE_INFINITY, 10], {
      splitAt: 0,
    });

    expect(width).toBe(16);
    expect(after).toBe("M1 16V2M13 16V2");
  });

  it("ignores a top of the scale that is not above 0", () => {
    expect(sparklineGeometry([5], { max: 0 }).after).toBe("M1 16V2");
    expect(sparklineGeometry([5], { max: Number.NaN }).after).toBe("M1 16V2");
  });

  it("splits the readings in half unless told where the change is", () => {
    const values = [1, 1, 1, 1, 1];

    expect(sparklineGeometry(values).before).toBe("M1 16V2M5 16V2");
    expect(sparklineGeometry(values, { splitAt: 4 }).after).toBe("M17 16V2");
  });

  it("keeps the split inside the readings", () => {
    const values = [1, 1];

    expect(sparklineGeometry(values, { splitAt: -3 }).before).toBe("");
    expect(sparklineGeometry(values, { splitAt: 9 }).after).toBe("");
    expect(sparklineGeometry(values, { splitAt: Number.NaN }).before).toBe("M1 16V2");
  });
});
