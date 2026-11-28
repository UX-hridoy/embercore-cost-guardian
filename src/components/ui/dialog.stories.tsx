import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Button } from "./button";
import { Checkbox } from "./checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./dialog";
import { RadioGroup, RadioGroupItem } from "./radio-group";

/**
 * Stories fill the dialog shell with the small dialogs from Figma board
 * 06.1. Each one starts open so it can be judged at a glance; press Escape
 * or Cancel to close it, and the button behind to open it again.
 */
const meta = {
  title: "Kit/Dialog",
  component: Dialog,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <div className="flex min-h-150 items-center justify-center">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Dialog>;

export default meta;

type Story = StoryObj<typeof meta>;

/** "Dismiss with a reason": a title, a description, a radio group and two buttons. */
export const DismissWithAReason: Story = {
  args: { defaultOpen: true },
  render: (args) => (
    <Dialog {...args}>
      <DialogTrigger asChild>
        <Button variant="outline">Dismiss…</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Why dismiss this finding?</DialogTitle>
          <DialogDescription>Your answer applies to training-cluster-2 only.</DialogDescription>
        </DialogHeader>
        <RadioGroup aria-label="Reason for dismissing" defaultValue="busy">
          <RadioGroupItem
            value="busy"
            label="It is actually busy"
            description="Mutes idle findings here for 7 days."
          />
          <RadioGroupItem
            value="protect"
            label="Protect it"
            description="Guardian never flags or touches it again."
          />
          <RadioGroupItem
            value="later"
            label="Not now"
            description="Hides this finding. It can come back."
          />
        </RadioGroup>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button>Dismiss</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
};

/** "Protect a resource": a taller body of checkboxes. */
export const ProtectAResource: Story = {
  args: { defaultOpen: true },
  render: (args) => (
    <Dialog {...args}>
      <DialogTrigger asChild>
        <Button variant="outline">Protect a resource</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Protect a resource</DialogTitle>
          <DialogDescription>Guardian still reports on these, but never acts.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <Checkbox label="eval-runner" description="1 × A100 · steady" defaultChecked />
          <Checkbox label="finetune-llama-70b" description="4 × H200 · training" />
          <Checkbox label="training-cluster-2" description="3 × H100 · idle 24 h" />
          <Checkbox
            label="prod-inference"
            description="Already protected"
            defaultChecked
            disabled
          />
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button>Protect 1 resource</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
};

/** A confirmation with a destructive action, and a title that wraps onto two lines. */
export const DestructiveAction: Story = {
  args: { defaultOpen: true },
  render: (args) => (
    <Dialog {...args}>
      <DialogTrigger asChild>
        <Button variant="outline">Stop without snapshot…</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Stop training-cluster-2 without taking a safety copy first?</DialogTitle>
          <DialogDescription>The cluster stops now and no snapshot is taken.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button variant="destructive">Stop without snapshot</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
};

/** Closed: click the button, or reach it with the Tab key and press Enter. */
export const Closed: Story = {
  args: { defaultOpen: false },
  render: DismissWithAReason.render,
};
