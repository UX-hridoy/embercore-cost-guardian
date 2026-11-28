import { useLayoutEffect, useState, type RefObject } from "react";

/**
 * The width of an element in pixels, kept up to date as it changes size.
 *
 * It is 0 until the element has been measured: on the server, on the very
 * first render, and wherever nothing is laid out (the simulated browser of
 * the unit tests). Callers treat 0 as "not known yet" and fall back to the
 * designed width.
 *
 * The first measurement happens before the browser paints, so a chart never
 * shows at one size and then jumps to another.
 */
function useElementWidth(ref: RefObject<HTMLElement | null>): number {
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;

    const measure = () => {
      setWidth(element.offsetWidth);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return width;
}

export { useElementWidth };
