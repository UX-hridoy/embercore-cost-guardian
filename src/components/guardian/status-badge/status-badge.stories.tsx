import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { StatusBadge } from "./status-badge";

/**
 * Stories mirror the Figma Status Badge: every Tone. The badge is
 * decoration, so each story sets it beside the words a panel puts there.
 */
const meta = {
  title: "Guardian/Status Badge",
  component: StatusBadge,
  args: { tone: "waste" },
  argTypes: {
    tone: {
      control: "select",
      options: ["waste", "budget", "progress", "done", "failed", "cancelled", "undo", "info"],
    },
  },
  decorators: [
    (Story) => (
      <div className="bg-card rounded-xl p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof StatusBadge>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Change any prop in the Controls panel below. */
export const Playground: Story = {};

/** Ember flame: an idle resource is wasting money. */
export const Waste: Story = {};

/** Indigo wallet: a budget finding. */
export const Budget: Story = { args: { tone: "budget" } };

/** Indigo spinner: an action is running. Still when motion is reduced. */
export const Progress: Story = { args: { tone: "progress" } };

/** Mint check: the action finished. */
export const Done: Story = { args: { tone: "done" } };

/** Red alert: the action failed. */
export const Failed: Story = { args: { tone: "failed" } };

/** Amber minus: the action was cancelled. */
export const Cancelled: Story = { args: { tone: "cancelled" } };

/** Indigo arrow: an action undone. */
export const Undo: Story = { args: { tone: "undo" } };

/** Indigo shield: information only. */
export const Info: Story = { args: { tone: "info" } };

/** All eight, in the order of the Figma component. */
export const Tones: Story = {
  render: () => (
    <div className="flex gap-4">
      {(
        ["waste", "budget", "progress", "done", "failed", "cancelled", "undo", "info"] as const
      ).map((tone) => (
        <StatusBadge key={tone} tone={tone} />
      ))}
    </div>
  ),
};

/**
 * As it sits at the top of the review panel: 14px from the title copy,
 * centered on it. The eyebrow says in words what the badge shows.
 */
export const InPanelTitle: Story = {
  render: () => (
    <div className="flex items-center gap-3.5">
      <StatusBadge tone="waste" />
      <div className="flex flex-col">
        <span className="text-label-caps text-muted-foreground">Idle Watchdog · Finding</span>
        <span className="text-title-lg text-foreground">3 H100s look idle</span>
      </div>
    </div>
  ),
};
