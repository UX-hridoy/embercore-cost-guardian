import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { toast, Toaster } from "@/components/ui/sonner";

import { showToast, ToastMessage } from "./toast";

const SECOND = 1000;
const MINUTE = 60 * SECOND;

const startedAt = new Date("2026-11-29T08:12:00.000Z");
const expiresAt = new Date("2026-11-29T08:22:00.000Z");
const tenMinutes = { startedAt, expiresAt };

const stopped = {
  title: "3 H100s stopped",
  detail: "Snapshot saved. Saving up to $214.88 a day.",
};

function slot(container: HTMLElement, name: string): HTMLElement {
  const element = container.querySelector<HTMLElement>(`[data-slot=${name}]`);
  if (!element) throw new Error(`The toast has no ${name}`);
  return element;
}

describe("ToastMessage", () => {
  it("renders the title and the detail line", () => {
    render(<ToastMessage {...stopped} onDismiss={() => undefined} />);

    expect(screen.getByText("3 H100s stopped")).toHaveClass("text-sm", "font-medium");
    expect(screen.getByText("Snapshot saved. Saving up to $214.88 a day.")).toHaveClass(
      "text-caption",
      "text-muted-foreground",
    );
  });

  it("shows a mint check tile that is hidden from screen readers", () => {
    const { container } = render(<ToastMessage {...stopped} onDismiss={() => undefined} />);

    const tile = slot(container, "toast-icon");
    expect(tile).toHaveClass(
      "bg-status-success-subtle",
      "border-status-success-border",
      "text-status-success",
      "size-8",
      "rounded-md",
    );
    expect(tile).toHaveAttribute("aria-hidden", "true");
    expect(tile.querySelector("svg")).toHaveClass("lucide-check");
  });

  it("has no button and no countdown without undo", () => {
    const { container } = render(<ToastMessage {...stopped} onDismiss={() => undefined} />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(container.querySelector("[data-slot=toast-countdown]")).not.toBeInTheDocument();
  });

  it("shows Undo as a small outline button, with no countdown unless a window is given", () => {
    const { container } = render(
      <ToastMessage {...stopped} undo={{ onUndo: () => undefined }} onDismiss={() => undefined} />,
    );

    const undo = screen.getByRole("button", { name: "Undo" });
    expect(undo).toHaveAttribute("data-variant", "outline");
    expect(undo).toHaveAttribute("data-size", "sm");
    expect(container.querySelector("[data-slot=toast-countdown]")).not.toBeInTheDocument();
  });

  it("runs undo once and closes the toast, even when pressed twice", async () => {
    const user = userEvent.setup();
    const onUndo = vi.fn();
    const onDismiss = vi.fn();
    render(<ToastMessage {...stopped} undo={{ onUndo }} onDismiss={onDismiss} />);

    await user.dblClick(screen.getByRole("button", { name: "Undo" }));

    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("reaches Undo with Tab and runs it with Enter", async () => {
    const user = userEvent.setup();
    const onUndo = vi.fn();
    render(<ToastMessage {...stopped} undo={{ onUndo }} onDismiss={() => undefined} />);

    await user.tab();
    expect(screen.getByRole("button", { name: "Undo" })).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(onUndo).toHaveBeenCalledTimes(1);
  });

  describe("with an undo window", () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(startedAt.getTime() + 2 * SECOND);
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    function renderCountdown(onDismiss = vi.fn(), onUndo = vi.fn()) {
      const view = render(
        <ToastMessage {...stopped} undo={{ onUndo, window: tenMinutes }} onDismiss={onDismiss} />,
      );
      return { ...view, onDismiss, onUndo };
    }

    it("shows the time left under a meter of the share left", () => {
      const { container } = renderCountdown();

      expect(screen.getByText("Undo available for 9:58")).toHaveClass(
        "text-metric-sm",
        "text-muted-foreground",
      );
      const fill = slot(container, "tick-meter-fill");
      expect(Number.parseFloat(fill.style.width)).toBeCloseTo(99.667, 2);
      expect(slot(container, "tick-meter")).toHaveClass("h-1.5", "w-full");
    });

    it("counts down with the clock", () => {
      const { container } = renderCountdown();

      act(() => {
        vi.advanceTimersByTime(5 * MINUTE);
      });

      expect(screen.getByText("Undo available for 4:58")).toBeInTheDocument();
      const fill = slot(container, "tick-meter-fill");
      expect(Number.parseFloat(fill.style.width)).toBeCloseTo(49.667, 2);
    });

    it("hides the meter and the ticking time from screen readers", () => {
      const { container } = renderCountdown();

      expect(slot(container, "tick-meter")).toHaveAttribute("aria-hidden", "true");
      expect(screen.queryByRole("meter")).not.toBeInTheDocument();
      expect(screen.getByText("Undo available for 9:58")).toHaveAttribute("aria-hidden", "true");
    });

    it("gives screen readers one sentence that does not change as time passes", () => {
      renderCountdown();

      const spoken = screen.getByText("Undo available for about 10 minutes.");
      expect(spoken).toHaveClass("sr-only");

      act(() => {
        vi.advanceTimersByTime(5 * MINUTE);
      });
      expect(spoken).toHaveTextContent("Undo available for about 10 minutes.");
    });

    it("closes the toast when the window ends, and not before", () => {
      const { onDismiss } = renderCountdown();

      act(() => {
        vi.advanceTimersByTime(10 * MINUTE - 2 * SECOND - 1);
      });
      expect(onDismiss).not.toHaveBeenCalled();
      expect(screen.getByText("Undo available for 0:01")).toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it("still undoes once while the countdown runs", () => {
      const { onUndo, onDismiss } = renderCountdown();

      fireEvent.click(screen.getByRole("button", { name: "Undo" }));
      fireEvent.click(screen.getByRole("button", { name: "Undo" }));

      expect(onUndo).toHaveBeenCalledTimes(1);
      expect(onDismiss).toHaveBeenCalledTimes(1);
    });
  });
  describe("with an undo window on a given clock", () => {
    /** The data layer's demo clock: a year behind the browser, ticking at the same rate. */
    const YEAR = 365 * 24 * 60 * MINUTE;
    const demoClock = () => Date.now() - YEAR;

    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(startedAt.getTime() + YEAR + 2 * SECOND);
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("shows the real time left on that clock, and tells screen readers the same", () => {
      render(
        <ToastMessage
          {...stopped}
          undo={{ onUndo: () => undefined, window: tenMinutes }}
          now={demoClock}
          onDismiss={() => undefined}
        />,
      );

      expect(screen.getByText("Undo available for 9:58")).toBeInTheDocument();
      expect(screen.getByText("Undo available for about 10 minutes.")).toHaveClass("sr-only");
    });

    it("closes the toast at that clock's deadline", () => {
      const onDismiss = vi.fn();
      render(
        <ToastMessage
          {...stopped}
          undo={{ onUndo: () => undefined, window: tenMinutes }}
          now={demoClock}
          onDismiss={onDismiss}
        />,
      );

      act(() => {
        vi.advanceTimersByTime(10 * MINUTE - 2 * SECOND - 1);
      });
      expect(onDismiss).not.toHaveBeenCalled();

      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(onDismiss).toHaveBeenCalledTimes(1);
    });
  });
});

describe("showToast", () => {
  afterEach(() => {
    act(() => {
      toast.dismiss();
    });
  });

  it("shows the message on the kit toast surface, in the polite region", async () => {
    render(<Toaster />);

    act(() => {
      showToast(stopped);
    });

    const item = await screen.findByRole("listitem");
    expect(within(item).getByText("3 H100s stopped")).toBeInTheDocument();
    expect(item).toHaveClass("bg-secondary", "border-primary-border", "rounded-lg", "p-4");
    expect(screen.getByRole("region", { name: /Notifications/ })).toHaveAttribute(
      "aria-live",
      "polite",
    );
    expect(screen.getByRole("region", { name: /Notifications/ })).toContainElement(item);
  });

  it("leaves after the kit's usual time when there is no undo window", () => {
    render(<Toaster />);

    let id: string | number = "";
    act(() => {
      id = showToast({ ...stopped, undo: { onUndo: () => undefined } });
    });

    const shown = toast.getToasts().find((item) => item.id === id);
    expect(shown).toBeDefined();
    expect(shown && "duration" in shown ? shown.duration : undefined).toBeUndefined();
  });

  it("stays until the undo window ends when it has one", () => {
    render(<Toaster />);

    const now = Date.now();
    const window = { startedAt: new Date(now), expiresAt: new Date(now + 10 * MINUTE) };
    let id: string | number = "";
    act(() => {
      id = showToast({ ...stopped, undo: { onUndo: () => undefined, window } });
    });

    const shown = toast.getToasts().find((item) => item.id === id);
    expect(shown && "duration" in shown ? shown.duration : undefined).toBe(Infinity);
  });

  it("runs undo once and removes the toast", async () => {
    const user = userEvent.setup();
    const onUndo = vi.fn();
    render(<Toaster />);

    act(() => {
      showToast({ ...stopped, undo: { onUndo } });
    });

    await user.click(await screen.findByRole("button", { name: "Undo" }));

    expect(onUndo).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("listitem")).not.toBeInTheDocument());
  });

  it("passes the given clock on to the countdown", async () => {
    render(<Toaster />);

    const YEAR = 365 * 24 * 60 * MINUTE;
    const demoClock = () => Date.now() - YEAR;
    const demoNow = demoClock();
    const window = {
      startedAt: new Date(demoNow - 2 * SECOND),
      expiresAt: new Date(demoNow - 2 * SECOND + 10 * MINUTE),
    };
    act(() => {
      showToast({ ...stopped, undo: { onUndo: () => undefined, window }, now: demoClock });
    });

    const item = await screen.findByRole("listitem");
    expect(within(item).getByText("Undo available for 9:58")).toBeInTheDocument();
  });
});
