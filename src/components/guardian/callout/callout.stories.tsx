import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Callout } from "./callout";

/**
 * Stories mirror the Figma Callout: every Tone, with text taken from the
 * review panel screens. The box is shown at the panel's 510px, on a card, as
 * on the screens.
 */
const meta = {
  title: "Guardian/Callout",
  component: Callout,
  args: {
    tone: "warning",
    label: "Check first",
    message: "Something may still be uploading or downloading. Ask Maya before you stop it.",
  },
  argTypes: {
    tone: { control: "select", options: ["warning", "danger", "info"] },
  },
  decorators: [
    (Story) => (
      <div className="bg-card box-content w-127.5 rounded-xl p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Callout>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Change any prop in the Controls panel below. */
export const Playground: Story = {};

/** Amber: something to check before acting (medium confidence). */
export const Warning: Story = {};

/** Red: an error after an action. A screen reader reads it as soon as it appears. */
export const Danger: Story = {
  args: {
    tone: "danger",
    label: "Error",
    message: "The stop request timed out after 2 minutes (STOP-504). Your snapshot is safe.",
  },
};

/** Indigo: an explanation; nothing is wrong (low confidence). */
export const Info: Story = {
  args: {
    tone: "info",
    label: "No action proposed",
    message: "Probably preparing or downloading data. Guardian keeps watching.",
  },
};

/** One line of message: the 66px height of the Figma component. */
export const OneLine: Story = {
  args: {
    tone: "info",
    label: "Forecast",
    message: "Runs out around Wednesday 4:30 PM at the current $31.20 an hour.",
  },
};

/** A longer message wraps; the box grows. */
export const LongMessage: Story = {
  args: {
    label: "Limited signals",
    message:
      "This machine uses a custom image without Embercore’s helper, so Guardian can’t see logins. Confidence is capped at Medium.",
  },
};

/** The three tones together, as on the Figma component page. */
export const Tones: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <Callout tone="warning" label="Check first" message="Message text" />
      <Callout tone="danger" label="Check first" message="Message text" />
      <Callout tone="info" label="Check first" message="Message text" />
    </div>
  ),
};
