import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CircleAlert, Clock, Pause } from "lucide-react";

import { PageBanner } from "./page-banner";

const noop = () => undefined;

/**
 * Stories mirror the Figma Page Banner (Tone: Warning, Info, Danger) with
 * the text of the dashboard and Guardrails screens (01.5, 01.6, 04.2), at
 * the component's 720px. On a page it fills the content width.
 */
const meta = {
  title: "Guardian/Page Banner",
  component: PageBanner,
  args: {
    tone: "warning",
    icon: Clock,
    message: "Data is 12 minutes old. Guardian won’t act until it is fresh.",
    action: { label: "Refresh", onClick: noop },
  },
  argTypes: {
    tone: { control: "inline-radio", options: ["warning", "info", "danger"] },
    announce: { control: "inline-radio", options: ["polite", "assertive", "off"] },
    icon: { control: false },
  },
  render: (args) => (
    <div className="w-180 max-w-full">
      <PageBanner {...args} />
    </div>
  ),
} satisfies Meta<typeof PageBanner>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Change any prop in the Controls panel below. */
export const Playground: Story = {};

/** Amber, with a clock: the data is stale (dashboard 01.5). */
export const Warning: Story = {};

/** Indigo, with a pause mark: Guardian is paused (dashboard 01.6). */
export const Info: Story = {
  args: {
    tone: "info",
    icon: Pause,
    message: "Paused by Sam at 09:14. No new findings until you resume.",
    action: { label: "Resume", onClick: noop },
  },
};

/** The same indigo tone with another icon: unsaved changes on Guardrails (04.2). */
export const InfoUnsavedChanges: Story = {
  args: {
    tone: "info",
    icon: CircleAlert,
    message: "2 unsaved changes. One needs fixing before you can save.",
    action: { label: "Show me", onClick: noop },
  },
};

/**
 * Red: over the limit. It is read out at once (`role="alert"`). The text
 * is from the edge-case plan (C6); no screen draws this banner yet.
 */
export const Danger: Story = {
  args: {
    tone: "danger",
    icon: CircleAlert,
    message: "Over budget by $12. Nothing was stopped.",
    action: undefined,
  },
};

/** No button: the banner is 42px tall instead of 54px. */
export const WithoutAction: Story = {
  args: { action: undefined },
};

/** While the action runs, the button shows a spinner and cannot be pressed. */
export const ActionLoading: Story = {
  args: { action: { label: "Refreshing", onClick: noop, loading: true } },
};

/** A long message wraps; the icon and the button stay centered beside it. */
export const LongMessage: Story = {
  args: {
    message:
      "Data is 12 minutes old. Guardian won’t act until it is fresh. Existing findings stay listed, and their buttons come back as soon as new data arrives.",
  },
};

/** `announce="off"`: a banner that is on the page from the start has no live role. */
export const PartOfThePage: Story = {
  args: { announce: "off" },
};

/** Full content width, as on the dashboard (1128px). */
export const PageWidth: Story = {
  render: (args) => (
    <div className="w-282">
      <PageBanner {...args} />
    </div>
  ),
  parameters: { layout: "padded" },
};
