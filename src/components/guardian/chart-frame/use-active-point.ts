import { useState, type FocusEvent, type KeyboardEvent, type PointerEvent } from "react";

type ActivePointOptions = {
  /** How many points the chart has, in reading order. */
  count: number;
  /** The width the chart's geometry was worked out for, in pixels. */
  width: number;
  /**
   * Which point lies under a horizontal position, counted in pixels from
   * the chart's left edge. `null` when there is none.
   */
  indexAt: (x: number) => number | null;
  /** One short sentence for a point, read aloud when the keyboard lands on it. */
  describe: (index: number) => string;
};

/** The handlers the chart's focusable element needs. */
type ActivePointHandlers = {
  onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  onPointerLeave: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  onBlur: (event: FocusEvent<HTMLElement>) => void;
};

type ActivePoint = {
  /** The point being inspected, or `null` when there is none. */
  index: number | null;
  /**
   * What a screen reader should hear now. Only set after a key press, so
   * moving the pointer across the chart never makes a screen reader talk.
   */
  announcement: string;
  /** Spread these on the chart's focusable element. */
  handlers: ActivePointHandlers;
};

/**
 * Which point of a chart is being inspected, by pointer or by keyboard.
 *
 * Pointer: the point under the pointer; none once the pointer leaves.
 *
 * Keyboard, as the task card and board 06.2 ask: Right and Left move one
 * point, Home and End jump to the first and last, Escape hides the tooltip.
 * From nothing, Right starts at the first point and Left at the last. The
 * ends do not wrap around. Leaving the chart with Tab clears it.
 */
function useActivePoint({ count, width, indexAt, describe }: ActivePointOptions): ActivePoint {
  const [active, setActive] = useState<{ index: number; by: "pointer" | "keyboard" } | null>(null);

  // A point that no longer exists (the data got shorter) is not active.
  const current = active !== null && active.index < count ? active : null;

  const pointTo = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    // The geometry may be worked out for another width than the one on
    // screen (before the first measurement), so positions are scaled to it.
    const scale = box.width > 0 ? width / box.width : 1;
    const index = indexAt((event.clientX - box.left) * scale);

    setActive((previous) => {
      if (index === null) return previous?.by === "pointer" ? null : previous;
      if (previous?.index === index && previous.by === "pointer") return previous;
      return { index, by: "pointer" };
    });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") {
      if (current !== null) setActive(null);
      return;
    }
    if (count === 0) return;

    const last = count - 1;
    const from = current?.index;
    let index: number;
    switch (event.key) {
      case "ArrowRight":
        index = from === undefined ? 0 : Math.min(last, from + 1);
        break;
      case "ArrowLeft":
        index = from === undefined ? last : Math.max(0, from - 1);
        break;
      case "Home":
        index = 0;
        break;
      case "End":
        index = last;
        break;
      default:
        return;
    }

    // Home and End would otherwise scroll the page.
    event.preventDefault();
    setActive({ index, by: "keyboard" });
  };

  return {
    index: current?.index ?? null,
    announcement: current?.by === "keyboard" ? describe(current.index) : "",
    handlers: {
      onPointerMove: pointTo,
      onPointerDown: pointTo,
      onPointerLeave: () => setActive((previous) => (previous?.by === "pointer" ? null : previous)),
      onKeyDown,
      onBlur: () => setActive(null),
    },
  };
}

export { useActivePoint };
export type { ActivePoint, ActivePointHandlers, ActivePointOptions };
