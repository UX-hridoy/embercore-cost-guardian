import { placeMarkers, usedPercent } from "./threshold-geometry";

describe("usedPercent", () => {
  it("is spent divided by budget, as a percentage", () => {
    expect(usedPercent(8240, 10000)).toBeCloseTo(82.4);
    expect(usedPercent(5000, 10000)).toBe(50);
  });

  it("is 0 when nothing is spent", () => {
    expect(usedPercent(0, 10000)).toBe(0);
  });

  it("stops at 100 when spending passes the budget", () => {
    expect(usedPercent(10000, 10000)).toBe(100);
    expect(usedPercent(11350, 10000)).toBe(100);
  });

  it("does not go below 0", () => {
    expect(usedPercent(-200, 10000)).toBe(0);
  });

  it.each([
    ["a zero budget", 8240, 0],
    ["a negative budget", 8240, -100],
    ["a budget that is not a number", 8240, Number.NaN],
    ["an endless budget", 8240, Number.POSITIVE_INFINITY],
    ["spending that is not a number", Number.NaN, 10000],
  ])("is 0 for %s, instead of dividing by nothing", (_case, spent, budget) => {
    expect(usedPercent(spent, budget)).toBe(0);
  });
});

describe("placeMarkers", () => {
  const warn = { percent: 80, label: "Warn 80%" };
  const pause = { percent: 95, label: "Pause 95%" };

  it("keeps both markers, left to right", () => {
    expect(placeMarkers([warn, pause])).toEqual([warn, pause]);
  });

  it("leaves out a marker that is missing", () => {
    expect(placeMarkers([warn, undefined])).toEqual([warn]);
    expect(placeMarkers([undefined, pause])).toEqual([pause]);
    expect(placeMarkers([undefined, undefined])).toEqual([]);
  });

  it("leaves out a marker whose position is not a number", () => {
    expect(placeMarkers([{ percent: Number.NaN, label: "Warn" }, pause])).toEqual([pause]);
  });

  it("keeps positions inside 0 to 100", () => {
    expect(
      placeMarkers([
        { percent: -5, label: "Warn" },
        { percent: 140, label: "Pause" },
      ]),
    ).toEqual([
      { percent: 0, label: "Warn" },
      { percent: 100, label: "Pause" },
    ]);
  });

  it("allows a marker at each end", () => {
    expect(
      placeMarkers([
        { percent: 0, label: "Warn 0%" },
        { percent: 100, label: "Pause 100%" },
      ]).map((marker) => marker.percent),
    ).toEqual([0, 100]);
  });

  it("puts a warn line that is above the pause line after it", () => {
    expect(placeMarkers([{ percent: 97, label: "Warn 97%" }, pause]).map((m) => m.label)).toEqual([
      "Pause 95%",
      "Warn 97%",
    ]);
  });

  it("keeps the given order for two markers at the same place", () => {
    expect(placeMarkers([{ percent: 95, label: "Warn 95%" }, pause]).map((m) => m.label)).toEqual([
      "Warn 95%",
      "Pause 95%",
    ]);
  });

  it("does not change the markers it was given", () => {
    const given = { percent: 140, label: "Pause" };
    placeMarkers([given]);

    expect(given.percent).toBe(140);
  });
});
