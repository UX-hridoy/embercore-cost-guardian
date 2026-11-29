"use client";

import { Check } from "lucide-react";
import { useRef, useState } from "react";

import { TickMeter } from "@/components/guardian/tick-meter/tick-meter";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { toast } from "@/components/ui/sonner";

import { formatCountdown, spokenTimeLeft, timeLeft, type UndoWindow } from "./undo-countdown";
import { useUndoCountdown } from "./use-undo-countdown";

/** The way back from the action a toast confirms. */
type ToastUndo = {
  /** Runs once when "Undo" is pressed. The toast then closes. */
  onUndo: () => void;
  /**
   * The period in which undo is guaranteed, from the action's data
   * (`executedAt` and `undoExpiresAt`). With it, the toast shows the
   * countdown and stays until the window closes. Without it, the toast
   * leaves after about 5 seconds like any other.
   */
  window?: UndoWindow;
};

type ToastMessageProps = {
  /** What happened, in a few words: "3 H100s stopped". */
  title: string;
  /** One line of detail: "Snapshot saved. Saving up to $214.88 a day." */
  detail: string;
  /** Adds the "Undo" button, and the countdown when it has a `window`. */
  undo?: ToastUndo;
  /**
   * The clock the undo window's dates are measured on, in milliseconds.
   * Defaults to the browser's clock. Pass the data layer's clock when the
   * dates come from it, so they need no shifting.
   */
  now?: () => number;
  /** Closes the toast. Called after Undo is pressed and when the undo window ends. */
  onDismiss: () => void;
};

/**
 * What is inside a toast: a mint check tile, a title, a line of detail, an
 * optional "Undo" button and an optional countdown. App code does not use
 * this directly; it calls `showToast`, which puts it on the kit's toast
 * surface.
 *
 * The countdown is a Tick Meter that empties as the undo window runs out,
 * over the time left as "9:58". Both follow the real deadline and move
 * once a second in small steps, so there is no animation to switch off
 * for people who ask for reduced motion.
 *
 * For screen readers the meter and the changing time are hidden, because
 * a toast is a live region and would otherwise speak every second. They
 * hear one sentence instead, when the toast appears: "Undo available for
 * about 10 minutes."
 */
function ToastMessage({ title, detail, undo, now = Date.now, onDismiss }: ToastMessageProps) {
  const undone = useRef(false);
  const countdown = useUndoCountdown(undo?.window, onDismiss, now);
  const [spokenWindow] = useState(() =>
    undo?.window ? spokenTimeLeft(timeLeft(undo.window, now())) : null,
  );

  /** A second press while the toast is closing must not undo twice. */
  const handleUndo = () => {
    if (!undo || undone.current) return;
    undone.current = true;
    undo.onUndo();
    onDismiss();
  };

  return (
    <div data-slot="toast-message" className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <span
          data-slot="toast-icon"
          aria-hidden="true"
          className="border-status-success-border bg-status-success-subtle text-status-success flex size-8 shrink-0 items-center justify-center rounded-md border"
        >
          <Icon icon={Check} className="size-3.75" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p data-slot="toast-title" className="text-foreground text-sm font-medium">
            {title}
          </p>
          <p data-slot="toast-detail" className="text-caption text-muted-foreground">
            {detail}
          </p>
        </div>
        {undo ? (
          <Button variant="outline" size="sm" onClick={handleUndo}>
            Undo
          </Button>
        ) : null}
      </div>
      {countdown ? (
        <div data-slot="toast-countdown" className="flex flex-col gap-1.5">
          <TickMeter value={countdown.percentLeft} className="h-1.5 w-full" />
          <p aria-hidden="true" className="text-metric-sm text-muted-foreground">
            Undo available for {formatCountdown(countdown.millisecondsLeft)}
          </p>
          <p className="sr-only">Undo available for {spokenWindow}.</p>
        </div>
      ) : null}
    </div>
  );
}

type ShowToastOptions = Omit<ToastMessageProps, "onDismiss">;

/**
 * Shows a toast: the short confirmation at the bottom right. This is the
 * one way app code shows one. It takes meaning, not looks, so every toast
 * matches the design.
 *
 *     showToast({
 *       title: "3 H100s stopped",
 *       detail: "Snapshot saved. Saving up to $214.88 a day.",
 *       undo: { onUndo, window: { startedAt, expiresAt } },
 *       now: currentTime, // the data layer's clock, from @/api
 *     });
 *
 * `now` is optional: the clock the window's dates come from. Leave it out
 * when they are on the browser's clock.
 *
 * How long it stays: about 5 seconds, or until the undo window closes
 * when `undo.window` is given. A new toast replaces the one on screen.
 * The page needs the kit `Toaster` mounted once, in the app layout.
 *
 * Screen readers hear it politely: it waits for a pause and never
 * interrupts.
 *
 * A toast must never be the only way to learn something important or the
 * only place to undo. It disappears, and it can be missed. Whatever it
 * says must also be on the page: in the review panel, on the dashboard,
 * or in the Activity log.
 *
 * It returns the toast's id.
 */
function showToast(options: ShowToastOptions): string | number {
  return toast.custom((id) => <ToastMessage {...options} onDismiss={() => toast.dismiss(id)} />, {
    duration: options.undo?.window ? Infinity : undefined,
  });
}

export { showToast, ToastMessage };
export type { ShowToastOptions, ToastMessageProps, ToastUndo };
