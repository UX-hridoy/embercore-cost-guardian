import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { MetaChip, type MetaChipProps } from "./meta-chip";

/**
 * Stories mirror the Figma Meta Chip: every Kind, with the text each one
 * carries on the screens. Chips sit on a card, so the stories draw one.
 */
const meta = {
  title: "Guardian/Meta Chip",
  component: MetaChip,
  args: { kind: "region", label: "us-east" },
  argTypes: {
    kind: {
      control: "select",
      options: ["owner", "region", "capacity", "project", "date", "time", "gpu"],
    },
  },
  decorators: [
    (Story) => (
      <div className="bg-card rounded-xl p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<MetaChipProps>;

export default meta;

type Story = StoryObj<MetaChipProps>;

/** Change any prop in the Controls panel below. */
export const Playground: Story = {};

/** A person, with their initial in a small avatar. */
export const Owner: Story = {
  args: { kind: "owner", label: "maya@acme.ai", initial: "M" },
};

export const Region: Story = {};

export const Capacity: Story = {
  args: { kind: "capacity", label: "on-demand" },
};

export const Project: Story = {
  args: { kind: "project", label: "llm-research" },
};

export const Date: Story = {
  args: { kind: "date", label: "resets Dec 1" },
};

export const Time: Story = {
  args: { kind: "time", label: "next in 5 min" },
};

/** Not used on a screen yet; the label is the hero finding's GPU model. */
export const Gpu: Story = {
  args: { kind: "gpu", label: "H100" },
};

/** The chips of the "Idle GPUs" zone card: 6px apart, in a row that wraps. */
export const Row: Story = {
  render: () => (
    <div className="flex flex-wrap gap-1.5">
      <MetaChip kind="owner" label="maya@acme.ai" initial="M" />
      <MetaChip kind="region" label="us-east" />
      <MetaChip kind="capacity" label="on-demand" />
    </div>
  ),
};

/**
 * The stress-test row in a narrow card. Chips wrap to a second row first;
 * the email is wider than the card, so it is cut off with "…". Reach it
 * with Tab, or hover it, to read the whole address.
 */
export const LongLabel: Story = {
  render: () => (
    <div className="flex w-64 flex-wrap gap-1.5">
      <MetaChip kind="owner" label="maya.fernandez-oyelaran@research.acme-labs.ai" initial="M" />
      <MetaChip kind="region" label="eu-west-2" />
      <MetaChip kind="capacity" label="on-demand" />
    </div>
  ),
};
