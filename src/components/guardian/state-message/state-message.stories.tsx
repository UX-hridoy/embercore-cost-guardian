import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Card } from "@/components/guardian/card/card";
import {
  Table,
  TableBody,
  TableCaption,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { StateMessage } from "./state-message";

const noop = () => undefined;

/**
 * Stories mirror the Figma State Message (Tone: Neutral, Danger) with the
 * text of the screens that use it: 01.2 first use, 01.4 all clear, 01.7
 * load error and 05.2 no results. The plain stories use the component's
 * 480px; the last three show it in a table, in a card and as a whole page.
 */
const meta = {
  title: "Guardian/State Message",
  component: StateMessage,
  args: {
    tone: "neutral",
    title: "Nothing needs you",
    detail: "Guardian checked 12 GPUs 40 s ago.",
  },
  argTypes: {
    tone: { control: "inline-radio", options: ["neutral", "danger"] },
    level: { control: "inline-radio", options: [2, 3, 4, 5, 6] },
    icon: { control: false },
  },
  render: (args) => (
    <div className="w-120 max-w-full">
      <StateMessage {...args} />
    </div>
  ),
} satisfies Meta<typeof StateMessage>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Change any prop in the Controls panel below. */
export const Playground: Story = {};

/** All clear: nothing to show and nothing wrong (dashboard 01.4). */
export const Neutral: Story = {};

/** First use: nothing has been found yet (dashboard 01.2). */
export const FirstUse: Story = {
  args: {
    title: "No findings yet",
    detail: "What Guardian notices will be listed here.",
  },
};

/**
 * A failed load (dashboard 01.7): a red badge, what happened, why nothing
 * is shown, and the way forward. No figures appear anywhere near it.
 */
export const Danger: Story = {
  args: {
    tone: "danger",
    title: "Couldn’t load Cost Guardian",
    detail: "No numbers are shown, because they could be out of date.",
    action: { label: "Try again", onClick: noop },
  },
};

/** No results for a filter, with the way out (Activity 05.2). */
export const WithAction: Story = {
  args: {
    title: "No activity from people today",
    detail: "Nobody has approved, dismissed or changed anything yet.",
    action: { label: "Clear filters", onClick: noop },
  },
};

/** While the action runs, the button shows a spinner and cannot be pressed. */
export const ActionLoading: Story = {
  args: {
    ...Danger.args,
    action: { label: "Trying again", onClick: noop, loading: true },
  },
};

/** A long line wraps and stays centered. */
export const LongDetail: Story = {
  args: {
    ...Danger.args,
    detail:
      "No numbers are shown, because they could be out of date. Guardian has not acted on anything while the data was missing.",
  },
};

/** Inside a table's `TableEmpty`, under the column headings (dashboard 01.4). */
export const InATable: Story = {
  render: (args) => (
    <div className="w-282">
      <Table>
        <TableCaption>Guardian findings</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Finding</TableHead>
            <TableHead className="w-40">Zone</TableHead>
            <TableHead className="w-40">Confidence</TableHead>
            <TableHead className="w-40">Impact</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableEmpty colSpan={4}>
            <StateMessage {...args} />
          </TableEmpty>
        </TableBody>
      </Table>
    </div>
  ),
  parameters: { layout: "padded" },
};

/** Inside a card taller than the message (Activity 05.2: 760 × 420). It stays in the middle. */
export const InACard: Story = {
  args: { ...WithAction.args },
  render: (args) => (
    <Card className="h-105 w-190 max-w-full">
      <StateMessage {...args} />
    </Card>
  ),
};

/** As the whole page (dashboard 01.7). The title is the page's second-level heading. */
export const FullPage: Story = {
  args: { ...Danger.args, level: 2 },
  render: (args) => (
    <div className="h-screen">
      <StateMessage {...args} />
    </div>
  ),
  parameters: { layout: "fullscreen" },
};
