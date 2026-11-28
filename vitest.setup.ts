// Adds readable assertions such as `toBeInTheDocument()` and
// `toHaveAccessibleName()` to every test file.
import "@testing-library/jest-dom/vitest";

/**
 * jsdom, the simulated browser unit tests run in, has no ResizeObserver.
 * Pop-up components (tooltip, popover, select, dialog) use it to measure
 * themselves, so a do-nothing stand-in is enough here. Real positioning is
 * checked in the browser by the story tests.
 */
class ResizeObserverStub implements ResizeObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

globalThis.ResizeObserver ??= ResizeObserverStub;

/**
 * jsdom has no `scrollIntoView` either. Select calls it when its list opens,
 * to bring the chosen option into view. Nothing scrolls in a unit test, so a
 * do-nothing stand-in is enough.
 */
Element.prototype.scrollIntoView ??= function scrollIntoView(): void {};
