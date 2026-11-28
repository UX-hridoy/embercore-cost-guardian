import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState, type ComponentProps } from "react";

import { Button } from "@/components/ui/button";

import { ConfirmDialog } from "./confirm-dialog";

/**
 * The dialog is controlled from outside, so each story keeps the `open`
 * state the way a screen would, and has a button to open it again. Focus
 * returns to that button when the dialog closes.
 */
function ConfirmDialogDemo({
  open: startsOpen,
  onOpenChange,
  ...props
}: ComponentProps<typeof ConfirmDialog>) {
  const [open, setOpen] = useState(startsOpen);

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        {props.confirmLabel}…
      </Button>
      <ConfirmDialog
        {...props}
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          onOpenChange(next);
        }}
      />
    </>
  );
}

/**
 * Stories mirror the Figma Confirm Dialog with the text of its two uses:
 * "Stop without a safety copy?" (screen 02.17) and "Turn on hard stop?"
 * (board 06.1).
 */
const meta = {
  title: "Guardian/Confirm Dialog",
  component: ConfirmDialog,
  args: {
    open: true,
    onOpenChange: () => undefined,
    onConfirm: () => undefined,
    title: "Stop without a safety copy?",
    description: "The cluster stops now and no snapshot is taken.",
    rows: [
      { icon: "keep", label: "Kept", value: "The 80 GB disk stays attached" },
      {
        icon: "lose",
        label: "Missing",
        value: "A snapshot. If the disk is damaged later, there is no way back",
      },
      { icon: "save", label: "Saves", value: "If it stays idle", amount: "up to $215.28/day" },
    ],
    confirmLabel: "Stop without snapshot",
  },
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <div className="flex min-h-130 items-start p-6">
        <Story />
      </div>
    ),
  ],
  render: (args) => <ConfirmDialogDemo {...args} />,
} satisfies Meta<typeof ConfirmDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Change any prop in the Controls panel below. */
export const Playground: Story = {};

/** The second confirmation after a failed snapshot (02.17). Focus starts on Cancel. */
export const StopWithoutSnapshot: Story = {};

/** Turning on the hard stop in Guardrails (06.1). */
export const TurnOnHardStop: Story = {
  args: {
    title: "Turn on hard stop?",
    description: "At 100% Guardian stops jobs without asking first.",
    rows: [
      { icon: "stop", label: "Stops", value: "Every unprotected job, gracefully" },
      { icon: "keep", label: "Kept", value: "Disks, and each job’s last checkpoint" },
      { icon: "lock", label: "Never", value: "Protected resources, such as prod-inference" },
    ],
    confirmLabel: "Turn on hard stop",
  },
};

/**
 * While the action runs: the red button shows a spinner, Cancel is off,
 * and Escape or a click outside does not close the dialog.
 */
export const Loading: Story = {
  args: { loading: true, loadingLabel: "Stopping" },
};

/** Closed: press the button, or reach it with Tab and press Enter. */
export const Closed: Story = {
  args: { open: false },
};
