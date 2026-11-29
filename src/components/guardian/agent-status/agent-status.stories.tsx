import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { AgentStatus } from "./agent-status";

/**
 * Stories mirror the Figma Agent Status: every Tone, with the label each
 * one carries on the dashboard screens.
 */
const meta = {
  title: "Guardian/Agent Status",
  component: AgentStatus,
  args: { tone: "live", label: "Checked 40 s ago" },
  argTypes: {
    announcement: { control: "text" },
    tone: { control: "select", options: ["live", "stale", "paused", "offline"] },
  },
} satisfies Meta<typeof AgentStatus>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Change any prop in the Controls panel below. */
export const Playground: Story = {};

/** Guardian is checking and its data is fresh. */
export const Live: Story = {};

/** The newest data is over 10 minutes old; Guardian proposes nothing. */
export const Stale: Story = {
  args: { tone: "stale", label: "Data is 12 min old" },
};

/** The person paused Guardian. */
export const Paused: Story = {
  args: { tone: "paused", label: "Guardian is paused" },
};

/** The dashboard is still loading; the same grey dot. */
export const Loading: Story = {
  args: { tone: "paused", label: "Loading" },
};

/** Guardian cannot reach the platform. */
export const Offline: Story = {
  args: { tone: "offline", label: "Not connected" },
};

/**
 * A precise, frequently updated label with a calm announcement. The page
 * shows "Checked 40 s ago"; screen readers hear only "Guardian is
 * watching", and hear it again only when the state changes.
 */
export const WithAnnouncement: Story = {
  args: { tone: "live", label: "Checked 40 s ago", announcement: "Guardian is watching" },
};
