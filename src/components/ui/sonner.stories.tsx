import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useEffect } from "react";

import { Button } from "./button";
import { toast, Toaster } from "./sonner";

/**
 * Stories show the toast surface with the two confirmations from the
 * screens (02.4 and 04.3). Each story shows its toast when it loads and
 * keeps it on screen; the button shows it again. The custom Toast layout
 * (icon tile, countdown meter) is a later component built on this surface.
 */
const meta = {
  title: "Kit/Sonner",
  component: Toaster,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <div className="flex min-h-80 items-start p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Toaster>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Shows one toast on load and again on each click, and clears it when the story is left. */
function ToastDemo({ label, show }: { label: string; show: () => void }) {
  useEffect(() => {
    show();
    return () => {
      toast.dismiss();
    };
  }, [show]);

  return (
    <>
      <Button variant="outline" onClick={show}>
        {label}
      </Button>
      <Toaster />
    </>
  );
}

const showUndo = () =>
  toast("3 H100s stopped", {
    id: "story-toast",
    description: "Snapshot saved. Saving up to $214.88 a day.",
    action: { label: "Undo", onClick: () => undefined },
    duration: Infinity,
  });

const showSaved = () =>
  toast("Guardrails saved", {
    id: "story-toast",
    description: "The monthly limit is now $14,000.",
    duration: Infinity,
  });

const showTitleOnly = () => toast("Link copied", { id: "story-toast", duration: Infinity });

const showSuccess = () =>
  toast.success("3 H100s stopped", {
    id: "story-toast",
    description: "Snapshot saved. Saving up to $214.88 a day.",
    duration: Infinity,
  });

const showError = () =>
  toast.error("Could not stop training-cluster-2", {
    id: "story-toast",
    description: "Nothing was changed. Try again in a moment.",
    duration: Infinity,
  });

/** "Stopped. Undo": a title, a detail line and an action button. */
export const WithAction: Story = {
  render: () => <ToastDemo label="Stop 3 H100s" show={showUndo} />,
};

/** A plain confirmation: a title and a detail line. */
export const TitleAndDescription: Story = {
  render: () => <ToastDemo label="Save guardrails" show={showSaved} />,
};

/** The shortest toast: one line. */
export const TitleOnly: Story = {
  render: () => <ToastDemo label="Copy link" show={showTitleOnly} />,
};

/** `toast.success` adds a mint check before the text. */
export const Success: Story = {
  render: () => <ToastDemo label="Stop 3 H100s" show={showSuccess} />,
};

/** `toast.error` adds a red icon before the text. */
export const Failure: Story = {
  render: () => <ToastDemo label="Stop 3 H100s" show={showError} />,
};
