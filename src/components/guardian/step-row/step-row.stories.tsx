import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { StepRow, Steps } from "./step-row";

/**
 * Stories mirror the Figma Step Row: every State, and the lists of steps
 * from the review panel screens. Each row sits in `Steps`, as it must in
 * the product. The list is shown at the panel's 510px, on a card, as on the
 * screens.
 */
const meta = {
  title: "Guardian/Step Row",
  component: StepRow,
  args: { state: "pending", number: "01", text: "Take a snapshot of the disk" },
  argTypes: {
    state: {
      control: "select",
      options: ["pending", "active", "done", "failed", "cancelled"],
    },
  },
  decorators: [
    (Story) => (
      <div className="bg-card rounded-xl p-6">
        <Story />
      </div>
    ),
  ],
  render: (args) => (
    <Steps className="w-127.5">
      <StepRow {...args} />
      <StepRow state="pending" number="02" text="Stop the 3 instances" />
    </Steps>
  ),
} satisfies Meta<typeof StepRow>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Change any prop in the Controls panel below. A second step follows, so the joining line shows. */
export const Playground: Story = {};

/** Not started: its number, and how long it should take. */
export const Pending: Story = {
  args: { status: "about 2 min" },
};

/** Running now: a turning spinner, still under reduced motion. Marked as the current step. */
export const Active: Story = {
  args: { state: "active" },
};

/** Finished: a mint check, and the text steps back to grey. */
export const Done: Story = {
  args: { state: "done" },
};

/** Failed: a red cross and the word "Failed". */
export const Failed: Story = {
  args: { state: "failed" },
};

/** Called off: an amber minus and the word "Cancelled". */
export const Cancelled: Story = {
  args: { state: "cancelled" },
};

/** Called off for a stated reason, which replaces the word on the right. */
export const CancelledWithReason: Story = {
  args: {
    state: "cancelled",
    text: "Re-check that it is still idle",
    status: "Busy again",
  },
};

/** The note on the right hidden. Screen readers still hear "Done". */
export const StatusHidden: Story = {
  args: { state: "done", hideStatus: true },
};

/** In a narrow space a long step wraps, and the joining line grows with it. */
export const LongText: Story = {
  args: {
    number: "03",
    text: "Stop the 3 instances, only if the snapshot succeeds",
    status: "about 1 min",
  },
  render: (args) => (
    <Steps className="w-70">
      <StepRow {...args} />
      <StepRow state="pending" number="04" text="Confirm billing has stopped and log the action" />
    </Steps>
  ),
};

/** "How Guardian will do it" in the review panel: nothing has started. */
export const Plan: Story = {
  render: () => (
    <Steps className="w-127.5">
      <StepRow
        state="pending"
        number="01"
        text="Re-check that it is still idle"
        status="a few seconds"
      />
      <StepRow
        state="pending"
        number="02"
        text="Take a snapshot of the disk"
        status="about 2 min"
      />
      <StepRow
        state="pending"
        number="03"
        text="Stop the 3 instances, only if the snapshot succeeds"
        status="about 1 min"
      />
      <StepRow state="pending" number="04" text="Confirm billing has stopped and log the action" />
    </Steps>
  ),
};

/** The action in progress: two steps done, the third running, the last waiting. */
export const InProgress: Story = {
  render: () => (
    <Steps className="w-127.5">
      <StepRow state="done" number="01" text="Re-check that it is still idle" />
      <StepRow state="done" number="02" text="Take a snapshot of the disk" />
      <StepRow state="active" number="03" text="Stop the 3 instances" />
      <StepRow
        state="pending"
        number="04"
        text="Confirm billing has stopped and log the action"
        status="Waiting"
      />
    </Steps>
  ),
};

/** The snapshot failed, so nothing after it started. */
export const SnapshotFailed: Story = {
  render: () => (
    <Steps className="w-127.5">
      <StepRow state="done" number="01" text="Re-check that it is still idle" />
      <StepRow state="failed" number="02" text="Take a snapshot of the disk" />
      <StepRow state="pending" number="03" text="Stop the 3 instances" status="Not started" />
      <StepRow
        state="pending"
        number="04"
        text="Confirm billing has stopped and log the action"
        status="Not started"
      />
    </Steps>
  ),
};

/** The re-check found the machine busy again, so the action was called off. */
export const RecheckFailed: Story = {
  render: () => (
    <Steps className="w-127.5">
      <StepRow
        state="cancelled"
        number="01"
        text="Re-check that it is still idle"
        status="Busy again"
      />
      <StepRow
        state="pending"
        number="02"
        text="Take a snapshot of the disk"
        status="Not started"
      />
      <StepRow state="pending" number="03" text="Stop the 3 instances" status="Not started" />
      <StepRow
        state="pending"
        number="04"
        text="Confirm billing has stopped and log the action"
        status="Not started"
      />
    </Steps>
  ),
};

/** Every step done. */
export const AllDone: Story = {
  render: () => (
    <Steps className="w-127.5">
      <StepRow state="done" number="01" text="Re-check that it is still idle" />
      <StepRow state="done" number="02" text="Take a snapshot of the disk" />
      <StepRow state="done" number="03" text="Stop the 3 instances" />
      <StepRow state="done" number="04" text="Confirm billing has stopped and log the action" />
    </Steps>
  ),
};
