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

/**
 * jsdom has no pointer capture. Sonner captures the pointer when a toast is
 * pressed, so that a swipe keeps following the finger. Unit tests only click,
 * so do-nothing stand-ins are enough.
 */
Element.prototype.setPointerCapture ??= function setPointerCapture(): void {};
Element.prototype.releasePointerCapture ??= function releasePointerCapture(): void {};
Element.prototype.hasPointerCapture ??= function hasPointerCapture(): boolean {
  return false;
};
