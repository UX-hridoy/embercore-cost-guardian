import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Card } from "@/components/guardian/card/card";

import { ChartTooltip } from "./chart-tooltip";

/**
 * Not a Figma component: the dark tooltip is drawn on board 06.2,
 * "Interaction details", beside each chart. Stories show it on a card, the
 * surface every chart sits on.
 */
const meta = {
  title: "Guardian/Chart Tooltip",
  component: ChartTooltip,
  args: {
    when: "Thu 20 Nov",
    value: "$748.80",
    detail: "2.2× the daily pace",
  },
  decorators: [
    (Story) => (
      <Card className="p-12">
        <Story />
      </Card>
    ),
  ],
} satisfies Meta<typeof ChartTooltip>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Change any prop in the Controls panel below. */
export const Playground: Story = {};

/** The Spend Chart specimen on board 06.2: 138 × 82px. */
export const SpendDay: Story = {};

/** The Idle Timeline specimen on board 06.2: 152 × 82px. */
export const TimelineHour: Story = {
  args: { when: "Mon 02:00", value: "GPU use 3%", detail: "Billed $8.97 this hour" },
};

/** Without the detail line it is two lines tall. */
export const WithoutDetail: Story = {
  args: { detail: undefined },
};

/** A missing reading still says so in words. */
export const NoReading: Story = {
  args: { when: "Sun 14:00", value: "No reading", detail: undefined },
};

/** Long words keep to one line each; the box grows to hold them. */
export const LongContent: Story = {
  args: {
    when: "Wednesday 26 November",
    value: "Around $1,204,748.80",
    detail: "Forecast at the current rate of $31.20 an hour",
  },
};
