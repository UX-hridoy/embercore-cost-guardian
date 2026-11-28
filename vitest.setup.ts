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
