import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { KeyValueList, KeyValueRow, type KeyValueRowProps } from "./key-value-row";

/**
 * Stories mirror the Figma Key Value Row: Layout (Row, Stacked, Icon) and
 * every Icon, with text taken from the review panel and the dashboard.
 * Each row sits in a `KeyValueList`, as it must in the product. The list
 * is shown at the panel's 510px, on a card, as on the screens.
 */
const meta = {
  title: "Guardian/Key Value Row",
  component: KeyValueRow,
  args: { label: "Stops", value: "3 × H100 in training-cluster-2" },
  decorators: [
    (Story) => (
      <div className="bg-card rounded-xl p-6">
        <Story />
      </div>
    ),
  ],
  render: (args) => (
    <KeyValueList className="w-127.5">
      <KeyValueRow {...args} />
    </KeyValueList>
  ),
} satisfies Meta<KeyValueRowProps>;

export default meta;

type Story = StoryObj<KeyValueRowProps>;

/** Change any prop in the Controls panel below. */
export const Playground: Story = {};

/** Label, value and amount on one line. The label column is 96px. */
export const Row: Story = {};

/** The same, with an amount at the right end. */
export const RowWithAmount: Story = {
  args: { amount: "$8.97/hr" },
};

/** Label over value, as in a zone card's footer. */
export const Stacked: Story = {
  args: { layout: "stacked", label: "Watching", value: "12 GPUs · 4 clusters" },
};

/** An icon tile, the label over the value, and an amount at the right end. */
export const WithIcon: Story = {
  args: { layout: "icon", icon: "stop", amount: "$8.97/hr" },
};

/**
 * A long value wraps, and the tile stays centered on the row. Shown at
 * 410px, the width of the list in the "Stop without snapshot" dialog.
 */
export const LongValue: Story = {
  args: {
    layout: "icon",
    icon: "lose",
    label: "Missing",
    value: "A snapshot. If the disk is damaged later, there is no way back",
  },
  render: (args: KeyValueRowProps) => (
    <KeyValueList className="w-102.5">
      <KeyValueRow {...args} />
    </KeyValueList>
  ),
};

/** Every icon, each with a label that says the same thing in words. */
export const Icons: Story = {
  render: () => (
    <KeyValueList className="w-127.5">
      <KeyValueRow layout="icon" icon="stop" label="Stops" value="3 × H100 in training-cluster-2" />
      <KeyValueRow layout="icon" icon="keep" label="Keeps" value="A snapshot of the 80 GB disk" />
      <KeyValueRow layout="icon" icon="lose" label="Not kept" value="Work since that checkpoint" />
      <KeyValueRow layout="icon" icon="save" label="Saves" value="If it stays idle" />
      <KeyValueRow
        layout="icon"
        icon="lock"
        label="Untouched"
        value="prod-inference and all other clusters"
      />
      <KeyValueRow
        layout="icon"
        icon="time"
        label="When"
        value="Spend reaches $9,500, which is 95%"
      />
      <KeyValueRow
        layout="icon"
        icon="restart"
        label="Resumes from"
        value="Its last checkpoint, saved 12 min ago"
      />
      <KeyValueRow
        layout="icon"
        icon="info"
        label="Guardian"
        value="Will not stop it, because nothing would be saved"
      />
    </KeyValueList>
  ),
};

/** The "What will change" list of the review panel: a line between rows, none above the first. */
export const WhatWillChange: Story = {
  render: () => (
    <KeyValueList className="w-127.5">
      <KeyValueRow
        layout="icon"
        icon="stop"
        label="Stops"
        value="3 × H100 in training-cluster-2"
        amount="$8.97/hr"
      />
      <KeyValueRow
        layout="icon"
        icon="keep"
        label="Keeps"
        value="A snapshot of the 80 GB disk. All files are kept"
        amount="$0.40/day"
      />
      <KeyValueRow
        layout="icon"
        icon="lose"
        label="Not kept"
        value="Programs running in memory. They start fresh after a restart"
      />
      <KeyValueRow
        layout="icon"
        icon="save"
        label="Saves"
        value="If it stays idle, net of snapshot storage"
        amount="up to $214.88/day"
      />
      <KeyValueRow
        layout="icon"
        icon="lock"
        label="Untouched"
        value="finetune-llama-70b, prod-inference and all other clusters"
      />
    </KeyValueList>
  ),
};

/** The footer of the Idle Watchdog zone card: three stacked rows side by side, 506px wide. */
export const ZoneFooter: Story = {
  render: () => (
    <KeyValueList orientation="horizontal" className="w-126.5">
      <KeyValueRow layout="stacked" label="Watching" value="12 GPUs · 4 clusters" />
      <KeyValueRow layout="stacked" label="Idle now" value="3 GPUs" />
      <KeyValueRow layout="stacked" label="Protected" value="prod-inference" />
    </KeyValueList>
  ),
};

/** Plain rows in a list, as the confirm dialogs use them. */
export const PlainList: Story = {
  render: () => (
    <KeyValueList className="w-127.5">
      <KeyValueRow label="Stops" value="3 × H100 in training-cluster-2" amount="$8.97/hr" />
      <KeyValueRow label="Keeps" value="A snapshot of the 80 GB disk" amount="$0.40/day" />
      <KeyValueRow label="Saves" value="If it stays idle" amount="up to $214.88/day" />
    </KeyValueList>
  ),
};
