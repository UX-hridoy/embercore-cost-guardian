import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Confidence } from "./confidence";

/**
 * Stories mirror the Figma Confidence: Signals 5 to 1, with the word each
 * count carries on the screens (5 High, 4 Medium, 2 and 1 Low).
 */
const meta = {
  title: "Guardian/Confidence",
  component: Confidence,
  args: { signals: 5, label: "High" },
  argTypes: {
    signals: { control: { type: "number", min: 0, max: 5, step: 1 } },
  },
} satisfies Meta<typeof Confidence>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Change any prop in the Controls panel below. */
export const Playground: Story = {};

/** All five signals agree. Guardian proposes an action. */
export const High: Story = {};

/** Four of five agree. Guardian proposes an action with a caution. */
export const MediumFour: Story = {
  args: { signals: 4, label: "Medium" },
};

/** Three of five agree. */
export const MediumThree: Story = {
  args: { signals: 3, label: "Medium" },
};

/** Two of five agree. */
export const LowTwo: Story = {
  args: { signals: 2, label: "Low" },
};

/** Only GPU use is low. Guardian mentions it and proposes nothing. */
export const LowOne: Story = {
  args: { signals: 1, label: "Low" },
};

/** Every count, in the order of the Figma component. */
export const Levels: Story = {
  render: () => (
    <div className="flex gap-6">
      <Confidence signals={5} label="High" />
      <Confidence signals={4} label="Medium" />
      <Confidence signals={3} label="Medium" />
      <Confidence signals={2} label="Low" />
      <Confidence signals={1} label="Low" />
    </div>
  ),
};
