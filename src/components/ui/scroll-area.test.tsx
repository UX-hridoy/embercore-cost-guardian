import { act, render, screen } from "@testing-library/react";

import { ScrollArea } from "./scroll-area";

/**
 * The simulated browser has no layout, so nothing ever overflows in it,
 * and the shared ResizeObserver stand-in never reports. These tests need
 * one overflowing box: they swap in an observer that can be fired by hand
 * and give the viewport a content height larger than its own.
 */
const observers: ResizeObserverCallback[] = [];

class FiringResizeObserver implements ResizeObserver {
  constructor(private readonly callback: ResizeObserverCallback) {
    observers.push(callback);
  }
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {
    observers.splice(observers.indexOf(this.callback), 1);
  }
}

function reportSizes(viewport: HTMLElement, sizes: { content: number; box: number }) {
  Object.defineProperty(viewport, "scrollHeight", { configurable: true, value: sizes.content });
  Object.defineProperty(viewport, "clientHeight", { configurable: true, value: sizes.box });
  act(() => {
    for (const callback of [...observers]) callback([], {} as ResizeObserver);
  });
}

function getViewport(): HTMLElement {
  const viewport = document.querySelector<HTMLElement>("[data-slot='scroll-area-viewport']");
  if (!viewport) throw new Error("The scroll area has no viewport");
  return viewport;
}

describe("ScrollArea", () => {
  beforeEach(() => {
    observers.length = 0;
    vi.stubGlobal("ResizeObserver", FiringResizeObserver);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders its content inside a viewport", () => {
    render(
      <ScrollArea className="h-65">
        <p>training-cluster-2</p>
      </ScrollArea>,
    );

    const viewport = getViewport();
    expect(viewport).toContainElement(screen.getByText("training-cluster-2"));
    expect(viewport.parentElement).toHaveAttribute("data-slot", "scroll-area");
    expect(viewport.parentElement).toHaveClass("h-65", "overflow-hidden");
  });

  it("is not a region and not a Tab stop without a label", () => {
    render(
      <ScrollArea>
        <button type="button">Review</button>
      </ScrollArea>,
    );
    const viewport = getViewport();
    reportSizes(viewport, { content: 454, box: 260 });

    expect(screen.queryByRole("region")).not.toBeInTheDocument();
    expect(viewport).not.toHaveAttribute("tabindex");
  });

  it("is a named region but not a Tab stop while its content fits", () => {
    render(
      <ScrollArea label="Clusters">
        <p>training-cluster-2</p>
      </ScrollArea>,
    );
    reportSizes(getViewport(), { content: 195, box: 260 });

    const region = screen.getByRole("region", { name: "Clusters" });
    expect(region).toBe(getViewport());
    expect(region).not.toHaveAttribute("tabindex");
  });

  it("becomes a Tab stop when its content overflows, and stops when it fits again", () => {
    render(
      <ScrollArea label="Clusters">
        <p>training-cluster-2</p>
      </ScrollArea>,
    );
    const viewport = getViewport();

    reportSizes(viewport, { content: 454, box: 260 });
    expect(screen.getByRole("region", { name: "Clusters" })).toHaveAttribute("tabindex", "0");

    reportSizes(viewport, { content: 195, box: 260 });
    expect(viewport).not.toHaveAttribute("tabindex");
  });

  it("shows the kit focus ring inside its edge", () => {
    render(
      <ScrollArea label="Clusters">
        <p>training-cluster-2</p>
      </ScrollArea>,
    );

    expect(getViewport()).toHaveClass(
      "focus-visible:ring-focus",
      "focus-visible:ring-inset",
      "outline-none",
    );
  });
});
