import {
  idleTimelineGeometry,
  timelineIndexAt,
  type TimelineReading,
} from "./idle-timeline-geometry";

/** `count` evenly spaced readings from 0 to `end`, all with one value. */
function evenly(count: number, end: number, value: number | null = 50): TimelineReading[] {
  return Array.from({ length: count }, (_, index) => ({ time: (index * end) / count, value }));
}

/** Every number in the geometry, to check that none is NaN or infinite. */
function numbers(geometry: ReturnType<typeof idleTimelineGeometry>): number[] {
  return [
    geometry.width,
    geometry.height,
    geometry.markerX ?? 0,
    geometry.markerLabelLeft ?? 0,
    geometry.idleLabel?.left ?? 0,
    geometry.idleLabel?.top ?? 0,
    ...geometry.ticks.flatMap((tick) => [tick.x, tick.center, tick.height, ...tick.hit]),
  ];
}

describe("idleTimelineGeometry", () => {
  it("draws the Figma grid: 72 readings at 504px are 4px ticks every 7px", () => {
    const { ticks, width, height } = idleTimelineGeometry({
      points: evenly(72, 2880),
      start: 0,
      end: 2880,
    });

    expect([width, height]).toEqual([504, 156]);
    expect(ticks).toHaveLength(72);
    expect(ticks.slice(0, 3).map((tick) => tick.x)).toEqual([0, 7, 14]);
    expect(ticks.at(-1)?.x).toBe(497);
    expect(ticks[0]?.center).toBe(2);
  });

  it("maps the scale to tick heights: 4px for 0, 140px for the top", () => {
    const { ticks } = idleTimelineGeometry({
      points: [
        { time: 0, value: 0 },
        { time: 1, value: 50 },
        { time: 2, value: 100 },
      ],
      start: 0,
      end: 3,
    });

    expect(ticks.map((tick) => tick.height)).toEqual([4, 72, 140]);
  });

  it("stops a reading above the scale at the top and counts a negative one as 0", () => {
    const { ticks } = idleTimelineGeometry({
      points: [
        { time: 0, value: 140 },
        { time: 1, value: -5 },
      ],
      start: 0,
      end: 2,
    });

    expect(ticks.map((tick) => tick.height)).toEqual([140, 4]);
  });

  it("uses `max` as the top of the scale", () => {
    const { ticks } = idleTimelineGeometry({
      points: [{ time: 0, value: 40 }],
      start: 0,
      end: 1,
      max: 80,
    });

    expect(ticks[0]?.height).toBe(72);
  });

  it("draws level ticks when every reading is equal, and 4px marks when all are 0", () => {
    const equal = idleTimelineGeometry({ points: evenly(10, 100, 50), start: 0, end: 100 });
    const zero = idleTimelineGeometry({ points: evenly(10, 100, 0), start: 0, end: 100 });

    expect(new Set(equal.ticks.map((tick) => tick.height))).toEqual(new Set([72]));
    expect(new Set(zero.ticks.map((tick) => tick.height))).toEqual(new Set([4]));
  });

  it("leaves a gap for a missing reading instead of a tick at zero", () => {
    const { ticks, paths } = idleTimelineGeometry({
      points: [
        { time: 0, value: 100 },
        { time: 1, value: null },
        { time: 2, value: Number.NaN },
        { time: 3, value: 100 },
      ],
      start: 0,
      end: 4,
      idleSince: 99,
    });

    expect(ticks.map((tick) => tick.height)).toEqual([140, 0, 0, 140]);
    expect(paths.work).toBe("M2 156V16M380 156V16");
  });

  it("places unevenly spaced readings by their time", () => {
    const { ticks } = idleTimelineGeometry({
      points: [
        { time: 0, value: 50 },
        { time: 10, value: 50 },
        { time: 50, value: 50 },
        { time: 90, value: 50 },
      ],
      start: 0,
      end: 100,
      width: 400,
    });

    expect(ticks.map((tick) => tick.x)).toEqual([0, 40, 200, 360]);
  });

  it("sorts readings by time and remembers where each came from", () => {
    const { ticks } = idleTimelineGeometry({
      points: [
        { time: 30, value: 1 },
        { time: 10, value: 2 },
        { time: 20, value: 3 },
      ],
      start: 0,
      end: 40,
    });

    expect(ticks.map((tick) => tick.index)).toEqual([1, 2, 0]);
  });

  it("leaves out readings outside the window or without a time", () => {
    const { ticks } = idleTimelineGeometry({
      points: [
        { time: -1, value: 50 },
        { time: 0, value: 50 },
        { time: 99, value: 50 },
        { time: 100, value: 50 },
        { time: Number.NaN, value: 50 },
      ],
      start: 0,
      end: 100,
    });

    expect(ticks.map((tick) => tick.index)).toEqual([1, 2]);
  });

  it("draws nothing for no readings", () => {
    const geometry = idleTimelineGeometry({ points: [], start: 0, end: 100 });

    expect(geometry.ticks).toEqual([]);
    expect(geometry.paths).toEqual({ work: "", idle: "", now: "" });
    expect(geometry.markerX).toBeNull();
  });

  it("draws one reading as one tick that the whole plot selects", () => {
    const { ticks } = idleTimelineGeometry({
      points: [{ time: 50, value: 100 }],
      start: 0,
      end: 100,
    });

    expect(ticks).toHaveLength(1);
    expect(ticks[0]).toMatchObject({ x: 252, height: 140, tone: "now", hit: [0, 504] });
  });

  it("draws no ticks when the window is empty or runs backwards", () => {
    const points = evenly(5, 100);

    for (const [start, end] of [
      [100, 100],
      [100, 0],
      [Number.NaN, 100],
      [0, Number.POSITIVE_INFINITY],
    ] as const) {
      const geometry = idleTimelineGeometry({ points, start, end, idleSince: 50 });
      expect(geometry.ticks).toEqual([]);
      expect(geometry.markerX).toBeNull();
      expect(numbers(geometry).every(Number.isFinite)).toBe(true);
    }
  });

  it("colors readings from `idleSince` on as idle and stands the marker there", () => {
    const { ticks, markerX, paths } = idleTimelineGeometry({
      points: evenly(4, 100),
      start: 0,
      end: 100,
      idleSince: 50,
    });

    expect(ticks.map((tick) => tick.tone)).toEqual(["work", "work", "idle", "idle"]);
    expect(markerX).toBe(252);
    expect(paths.now).toBe("");
  });

  it("marks the last four readings of a busy resource as now", () => {
    const { ticks, markerX } = idleTimelineGeometry({ points: evenly(6, 60), start: 0, end: 60 });

    expect(ticks.map((tick) => tick.tone)).toEqual(["work", "work", "now", "now", "now", "now"]);
    expect(markerX).toBeNull();
  });

  it("keeps the marker inside the plot when the idle moment is outside the window", () => {
    const before = idleTimelineGeometry({
      points: evenly(4, 100),
      start: 0,
      end: 100,
      idleSince: -50,
    });
    const after = idleTimelineGeometry({
      points: evenly(4, 100),
      start: 0,
      end: 100,
      idleSince: 500,
    });

    expect(before.markerX).toBe(0);
    expect(before.ticks.every((tick) => tick.tone === "idle")).toBe(true);
    expect(after.markerX).toBe(503);
    expect(after.ticks.every((tick) => tick.tone === "work")).toBe(true);
  });

  it("puts both labels 10px right of the marker, the idle label 10px over the idle ticks", () => {
    const { markerLabelLeft, idleLabel } = idleTimelineGeometry({
      points: [
        { time: 0, value: 91 },
        { time: 60, value: 4.41 },
      ],
      start: 0,
      end: 100,
      idleSince: 50,
      markerLabelWidth: 152,
      idleLabelWidth: 159,
    });

    expect(markerLabelLeft).toBe(262);
    // Idle ticks are 10px tall: the label ends 10px above them, at 136.
    expect(idleLabel).toEqual({ left: 262, top: 120 });
  });

  it("moves the marker label to the left when the right has no room, and drops the idle label", () => {
    const { markerLabelLeft, idleLabel } = idleTimelineGeometry({
      points: evenly(4, 100),
      start: 0,
      end: 100,
      idleSince: 87.5,
      markerLabelWidth: 152,
      idleLabelWidth: 159,
    });

    // The marker is at 441: the label ends 10px before it.
    expect(markerLabelLeft).toBe(279);
    expect(idleLabel).toBeNull();
  });

  it("keeps the marker label inside a plot too narrow for either side", () => {
    const { markerLabelLeft } = idleTimelineGeometry({
      points: evenly(4, 100),
      start: 0,
      end: 100,
      idleSince: 50,
      width: 200,
      markerLabelWidth: 152,
    });

    expect(markerLabelLeft).toBe(48);
  });

  it("keeps the idle label below the marker label when idle readings are tall", () => {
    const { idleLabel } = idleTimelineGeometry({
      points: [{ time: 60, value: 100 }],
      start: 0,
      end: 100,
      idleSince: 50,
    });

    expect(idleLabel?.top).toBe(20);
  });

  it("spreads the same ticks across a wide plot and squeezes them into a narrow one", () => {
    const wide = idleTimelineGeometry({
      points: evenly(72, 2880),
      start: 0,
      end: 2880,
      width: 918,
    });
    const narrow = idleTimelineGeometry({
      points: evenly(72, 2880),
      start: 0,
      end: 2880,
      width: 60,
    });
    const tiny = idleTimelineGeometry({ points: evenly(72, 2880), start: 0, end: 2880, width: 2 });

    expect(wide.ticks[1]?.x).toBe(12.75);
    expect(wide.ticks.at(-1)?.x).toBe(905.25);
    expect(narrow.ticks.every((tick) => tick.x >= 0 && tick.x <= 56)).toBe(true);
    expect(tiny.ticks.every((tick) => tick.x === 0)).toBe(true);
    for (const geometry of [wide, narrow, tiny]) {
      expect(numbers(geometry).every(Number.isFinite)).toBe(true);
    }
  });

  it("falls back to the designed width when the width is not known", () => {
    for (const width of [undefined, 0, -20, Number.NaN]) {
      expect(idleTimelineGeometry({ points: [], start: 0, end: 1, width }).width).toBe(504);
    }
  });

  it("never puts NaN in a path", () => {
    const { paths } = idleTimelineGeometry({
      points: [
        { time: 0, value: Number.POSITIVE_INFINITY },
        { time: 1, value: 0 },
        { time: 2, value: 100 },
      ],
      start: 0,
      end: 3,
      max: 0,
    });

    expect(Object.values(paths).join("")).not.toMatch(/NaN|Infinity/);
  });

  it("gives each tick a stretch that reaches halfway to its neighbours", () => {
    const { ticks } = idleTimelineGeometry({
      points: evenly(3, 90),
      start: 0,
      end: 90,
      width: 300,
    });

    expect(ticks.map((tick) => tick.hit)).toEqual([
      [0, 52],
      [52, 152],
      [152, 300],
    ]);
  });
});

describe("timelineIndexAt", () => {
  const { ticks } = idleTimelineGeometry({ points: evenly(3, 90), start: 0, end: 90, width: 300 });

  it("finds the tick whose stretch holds the position", () => {
    expect(timelineIndexAt(ticks, 0)).toBe(0);
    expect(timelineIndexAt(ticks, 51.9)).toBe(0);
    expect(timelineIndexAt(ticks, 52)).toBe(1);
    expect(timelineIndexAt(ticks, 300)).toBe(2);
  });

  it("finds nothing outside the plot, for a position that is not a number, or with no ticks", () => {
    expect(timelineIndexAt(ticks, -1)).toBeNull();
    expect(timelineIndexAt(ticks, 301)).toBeNull();
    expect(timelineIndexAt(ticks, Number.NaN)).toBeNull();
    expect(timelineIndexAt([], 10)).toBeNull();
  });
});
