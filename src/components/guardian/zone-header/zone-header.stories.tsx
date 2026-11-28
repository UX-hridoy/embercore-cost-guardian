import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ZoneHeader, ZoneHeaderLink } from "./zone-header";

/**
 * Stories mirror the Figma Zone Header: Tag (Now, Future), with and without
 * the link. The header is shown at 506px on a card, as inside a zone card on
 * the dashboard.
 */
const meta = {
  title: "Guardian/Zone Header",
  component: ZoneHeader,
  args: { title: "Idle Watchdog", tag: "Now" },
  argTypes: {
    level: { control: "inline-radio", options: [2, 3, 4, 5, 6] },
    children: { control: false },
  },
  decorators: [
    (Story) => (
      <div className="bg-card box-content w-126.5 rounded-xl p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ZoneHeader>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Change any prop in the Controls panel below. */
export const Playground: Story = {
  args: { children: <ZoneHeaderLink href="#instances">All instances</ZoneHeaderLink> },
};

/** The zone that looks at what is happening now. */
export const Now: Story = {
  args: { children: <ZoneHeaderLink href="#instances">All instances</ZoneHeaderLink> },
};

/** The zone that looks ahead. */
export const Future: Story = {
  args: {
    title: "Spend Guardrails",
    tag: "Future",
    children: <ZoneHeaderLink href="#guardrails">Edit guardrails</ZoneHeaderLink>,
  },
};

/** Without the link. */
export const WithoutLink: Story = {};

/** Without the tag. */
export const WithoutTag: Story = {
  args: {
    tag: undefined,
    children: <ZoneHeaderLink href="#instances">All instances</ZoneHeaderLink>,
  },
};

/** The title as a third-level heading, for a zone nested under another section. It looks the same. */
export const HeadingLevel: Story = {
  args: {
    level: 3,
    children: <ZoneHeaderLink href="#instances">All instances</ZoneHeaderLink>,
  },
};
