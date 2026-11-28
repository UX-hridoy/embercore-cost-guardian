import {
  spendChartGeometry,
  spendIndexAt,
  type SpendChartGeometry,
  type SpendDayAmount,
} from "./spend-chart-geometry";

function past(...amounts: (number | null)[]): SpendDayAmount[] {
  return amounts.map((amount) => ({ kind: "past", amount }));
}

function forecast(...amounts: (number | null)[]): SpendDayAmount[] {
  return amounts.map((amount) => ({ kind: "forecast", amount }));
}

/** Every number in the geometry, to check that none is NaN or infinite. */
function numbers(geometry: SpendChartGeometry): number[] {
  return [
    geometry.width,
    geometry.height,
    geometry.paceY ?? 0,
    geometry.paceLabelTop ?? 0,
    geometry.forecastLabel?.left ?? 0,
    geometry.forecastLabel?.top ?? 0,
    ...geometry.slots,
    ...geometry.bars.flatMap((bar) => [
      bar.x,
      bar.y,
      bar.width,
      bar.height,
      bar.radius,
      ...bar.hit,
    ]),
  ];
}

describe("spendChartGeometry", () => {
  it("draws the Figma grid: 30 days at 504px are 10px bars every 16.6px, 4px in", () => {
    const { bars, slots, width, height } = spendChartGeometry({
      days: past(...Array(30).fill(100)),
    });

    expect([width, height]).toEqual([504, 166]);
    expect(bars).toHaveLength(30);
    expect(bars.slice(0, 3).map((bar) => bar.x)).toEqual([4, 20.6, 37.2]);
    expect(bars.at(-1)?.x).toBe(485.4);
    expect(bars[0]).toMatchObject({ width: 10, radius: 2 });
    expect(slots).toHaveLength(30);
    expect(slots[7]).toBe(120.2);
  });

  it("draws the largest day 146px tall when there is no pace", () => {
    const { bars, paceY, paceLabelTop } = spendChartGeometry({ days: past(100, 200, 50) });

    expect(bars.map((bar) => bar.height)).toEqual([73, 146, 36.5]);
    expect(bars.map((bar) => bar.y)).toEqual([93, 20, 129.5]);
    expect(paceY).toBeNull();
    expect(paceLabelTop).toBeNull();
  });

  it("keeps the pace line where Figma draws it while every day is under 1.73 times the pace", () => {
    // Figma "on track": the line is 84.5px up (y 81.5) and its label ends 5.5px above it.
    const { bars, paceY, paceLabelTop } = spendChartGeometry({
      days: past(42.25, 84.5),
      pace: 84.5,
    });

    expect(paceY).toBe(81.5);
    expect(paceLabelTop).toBe(62);
    expect(bars.map((bar) => bar.height)).toEqual([42.25, 84.5]);
  });

  it("moves the pace line down when a day runs far over the pace", () => {
    const { bars, paceY } = spendChartGeometry({ days: past(100, 400), pace: 100 });

    expect(bars[1]?.height).toBe(146);
    expect(paceY).toBe(129.5);
  });

  it("draws no pace line for a pace that is missing, 0, negative or not a number", () => {
    for (const pace of [undefined, 0, -10, Number.NaN, Number.POSITIVE_INFINITY]) {
      const geometry = spendChartGeometry({ days: past(100), pace });
      expect(geometry.paceY).toBeNull();
      expect(geometry.bars[0]?.height).toBe(146);
    }
  });

  it("draws the pace line alone when there are no days", () => {
    const geometry = spendChartGeometry({ days: [], periodDays: 30, pace: 333.33 });

    expect(geometry.bars).toEqual([]);
    expect(geometry.slots).toHaveLength(30);
    expect(geometry.paceY).toBe(81.5);
    expect(geometry.forecastLabel).toBeNull();
  });

  it("draws nothing at all for no days and no period", () => {
    const geometry = spendChartGeometry({ days: [] });

    expect(geometry.bars).toEqual([]);
    expect(geometry.slots).toEqual([]);
    expect(numbers(geometry).every(Number.isFinite)).toBe(true);
  });

  it("draws one day as one bar across the whole plot", () => {
    const { bars } = spendChartGeometry({ days: [{ kind: "today", amount: 80 }] });

    expect(bars).toEqual([
      { kind: "today", x: 4, y: 20, width: 300, height: 146, radius: 2, hit: [0, 498] },
    ]);
  });

  it("draws equal days level", () => {
    const { bars } = spendChartGeometry({ days: past(50, 50, 50) });

    expect(bars.map((bar) => bar.height)).toEqual([146, 146, 146]);
  });

  it("draws a day of 0 as a 2px mark, also when every day is 0", () => {
    const mixed = spendChartGeometry({ days: past(0, 100) });
    const allZero = spendChartGeometry({ days: past(0, 0, 0) });

    expect(mixed.bars[0]).toMatchObject({ height: 2, y: 164, radius: 1 });
    expect(allZero.bars.map((bar) => bar.height)).toEqual([2, 2, 2]);
    expect(numbers(allZero).every(Number.isFinite)).toBe(true);
  });

  it("counts a negative amount as 0", () => {
    const { bars } = spendChartGeometry({ days: past(-40, 100) });

    expect(bars[0]?.height).toBe(2);
  });

  it("leaves the slot of a day without a figure empty, and keeps it selectable", () => {
    const { bars } = spendChartGeometry({ days: past(100, null, Number.NaN, 100), periodDays: 4 });

    expect(bars.map((bar) => bar.height)).toEqual([146, 0, 0, 146]);
    expect(bars[1]?.hit[1]).toBeGreaterThan(bars[1]?.hit[0] ?? 0);
    expect(bars[3]?.x).toBe(377.5);
  });

  it("leaves the rest of the period empty when the days stop early", () => {
    const { bars, slots } = spendChartGeometry({ days: past(100, 100), periodDays: 30 });

    expect(bars).toHaveLength(2);
    expect(bars[1]?.x).toBe(20.6);
    expect(slots).toHaveLength(30);
  });

  it("draws nothing past the end of the period", () => {
    const { bars } = spendChartGeometry({
      days: [...past(100, 100), ...forecast(900, 900)],
      periodDays: 3,
    });

    expect(bars).toHaveLength(3);
    expect(bars.at(-1)?.hit[1]).toBeLessThanOrEqual(504);
  });

  it("includes forecast days in the scale", () => {
    const { bars } = spendChartGeometry({ days: [...past(100), ...forecast(200)] });

    expect(bars.map((bar) => bar.height)).toEqual([73, 146]);
  });

  it("stands the forecast label over the first forecast day, 9.5px above the tallest one", () => {
    // Figma "over pace": forecast bars reach y 24.5, the label sits at y 1.
    const { forecastLabel } = spendChartGeometry({
      days: [
        ...past(...Array(24).fill(146)),
        ...forecast(141.5, 135.5, 141.5, 131.5, 137.5, 141.5),
      ],
      pace: 84.5,
    });

    expect(forecastLabel).toEqual({ left: 402.4, top: 1 });
  });

  it("lifts the forecast label to the pace label's line when the forecast is under the pace", () => {
    // Figma "on track": forecast bars are below the line, the label sits at y 62.
    const { forecastLabel } = spendChartGeometry({
      days: [...past(...Array(24).fill(73)), ...forecast(71, 68, 71, 66, 69, 71)],
      pace: 84.5,
    });

    expect(forecastLabel?.top).toBe(62);
  });

  it("pulls the forecast label left when it would leave the plot, and never above the top", () => {
    const { forecastLabel } = spendChartGeometry({
      days: [...past(...Array(29).fill(10)), ...forecast(100)],
      forecastLabelWidth: 53,
    });

    expect(forecastLabel).toEqual({ left: 451, top: 0 });
  });

  it("has no forecast label without a drawn forecast day", () => {
    expect(spendChartGeometry({ days: past(100) }).forecastLabel).toBeNull();
    expect(
      spendChartGeometry({ days: [...past(100), ...forecast(null)] }).forecastLabel,
    ).toBeNull();
  });

  it("grows the bars with the chart, as on the 1024px dashboard", () => {
    const { bars } = spendChartGeometry({ days: past(...Array(30).fill(100)), width: 918 });

    expect(bars[0]).toMatchObject({ x: 7.29, width: 18.21 });
    expect(bars[1]?.x).toBe(37.52);
    expect(bars.at(-1)?.x).toBe(884.12);
  });

  it("shrinks the corner radius with a very narrow bar and never returns NaN", () => {
    const narrow = spendChartGeometry({ days: past(...Array(30).fill(100)), width: 60, pace: 50 });

    expect(narrow.bars[0]).toMatchObject({ width: 1.19, radius: 0.6 });
    expect(numbers(narrow).every(Number.isFinite)).toBe(true);
  });

  it("falls back to the designed width when the width is not known", () => {
    for (const width of [undefined, 0, -20, Number.NaN]) {
      expect(spendChartGeometry({ days: [], width }).width).toBe(504);
    }
  });

  it("ignores a period that is not a whole positive number", () => {
    for (const periodDays of [0, -3, Number.NaN]) {
      expect(spendChartGeometry({ days: past(1, 2), periodDays }).bars).toHaveLength(2);
    }
    expect(spendChartGeometry({ days: past(1, 2), periodDays: 4.9 }).slots).toHaveLength(4);
  });

  it("gives each day its whole slot as the stretch that selects it", () => {
    const { bars } = spendChartGeometry({ days: past(...Array(30).fill(100)) });

    expect(bars[0]?.hit).toEqual([0.7, 17.3]);
    expect(bars[1]?.hit).toEqual([17.3, 33.9]);
  });
});

describe("spendIndexAt", () => {
  const { bars } = spendChartGeometry({ days: past(100, 100), periodDays: 30 });

  it("finds the day whose slot holds the position", () => {
    expect(spendIndexAt(bars, 9)).toBe(0);
    expect(spendIndexAt(bars, 17.3)).toBe(1);
  });

  it("finds nothing over the empty rest of the period or outside the plot", () => {
    expect(spendIndexAt(bars, 200)).toBeNull();
    expect(spendIndexAt(bars, -5)).toBeNull();
    expect(spendIndexAt(bars, Number.NaN)).toBeNull();
    expect(spendIndexAt([], 10)).toBeNull();
  });
});
