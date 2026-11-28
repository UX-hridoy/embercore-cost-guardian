import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { toast, Toaster } from "@/components/ui/sonner";

import { showToast, type ShowToastOptions } from "./toast";

const noop = () => undefined;
const SECOND = 1000;
const TEN_MINUTES = 10 * 60 * SECOND;

/** An undo window that opened `elapsed` milliseconds ago and lasts ten minutes, as in the data. */
function undoWindow(elapsed: number) {
  const startedAt = new Date(Date.now() - elapsed);
  return { startedAt, expiresAt: new Date(startedAt.getTime() + TEN_MINUTES) };
}

type ToastDemoProps = {
  /** The text of the button that shows the toast again. */
  trigger: string;
  /** Builds the toast. A function, so the undo window starts when the toast is shown. */
  build: () => ShowToastOptions;
};

/** Shows one toast on load and again on each click, and clears it when the story is left. */
function ToastDemo({ trigger, build }: ToastDemoProps) {
  useEffect(() => {
    showToast(build());
    return () => {
      toast.dismiss();
    };
  }, [build]);

  return (
    <>
      <Button variant="outline" onClick={() => showToast(build())}>
        {trigger}
      </Button>
      <Toaster />
    </>
  );
}

const stopped = (elapsed: number) => (): ShowToastOptions => ({
  title: "3 H100s stopped",
  detail: "Snapshot saved. Saving up to $214.88 a day.",
  undo: { onUndo: noop, window: undoWindow(elapsed) },
});

const stoppedJustNow = stopped(2 * SECOND);
const stoppedNineMinutesAgo = stopped(TEN_MINUTES - 42 * SECOND);

const saved = (): ShowToastOptions => ({
  title: "Guardrails saved",
  detail: "The monthly limit is now $14,000.",
  undo: { onUndo: noop },
});

const savedWithoutUndo = (): ShowToastOptions => ({
  title: "Guardrails saved",
  detail: "The monthly limit is now $14,000.",
});

/**
 * Stories show the two toasts from the screens (02.4 and 04.3) on the kit
 * toast surface, bottom right. Each story shows its toast when it loads;
 * the button shows it again. Toasts without a countdown leave after about
 * 5 seconds, so press the button to see them once more.
 */
const meta = {
  title: "Guardian/Toast",
  component: ToastDemo,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <div className="flex min-h-80 items-start p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ToastDemo>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * "Stopped. Undo" (02.4): the Undo button and the countdown. The meter
 * empties and the time counts down with the real undo window; the toast
 * stays until the window closes.
 */
export const UndoWithCountdown: Story = {
  args: { trigger: "Stop 3 H100s", build: stoppedJustNow },
};

/** The last minute of the window: the meter is nearly empty. The toast closes itself at 0:00. */
export const CountdownNearlyOver: Story = {
  args: { trigger: "Stop 3 H100s", build: stoppedNineMinutesAgo },
};

/** "Guardrails saved" (04.3): Undo without a countdown. It leaves after about 5 seconds. */
export const UndoWithoutCountdown: Story = {
  args: { trigger: "Save guardrails", build: saved },
};

/** A plain confirmation: nothing to undo. */
export const TitleAndDetail: Story = {
  args: { trigger: "Save guardrails", build: savedWithoutUndo },
};
