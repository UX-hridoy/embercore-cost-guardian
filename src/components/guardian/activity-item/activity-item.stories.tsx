import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ActivityItem, ActivityList, type ActivityItemProps } from "./activity-item";

/**
 * Stories mirror the Figma Activity Item (Actor: Guardian, Person, System)
 * and the timeline on the Activity page (05.1), at its 710px. Each item
 * sits in an `ActivityList`, as it must in the product.
 */
const meta = {
  title: "Guardian/Activity Item",
  component: ActivityItem,
  args: {
    actor: "guardian",
    time: "08:14",
    dateTime: "2026-11-24T08:14:00Z",
    message: "Stopped 3 H100s in training-cluster-2",
    meta: "GPUs held for undo until 08:25",
  },
  argTypes: {
    actor: { control: "inline-radio", options: ["guardian", "system"] },
  },
  decorators: [
    (Story) => (
      <div className="bg-card rounded-xl p-6">
        <Story />
      </div>
    ),
  ],
  render: (args) => (
    <ActivityList className="w-177.5">
      <ActivityItem {...args} />
      <ActivityItem
        actor="system"
        time="08:12"
        dateTime="2026-11-24T08:12:00Z"
        message="Snapshot of the 80 GB disk saved"
        meta="us-east · took 1 min 52 s"
        amount="$0.40/day"
      />
    </ActivityList>
  ),
} satisfies Meta<ActivityItemProps>;

export default meta;

type Story = StoryObj<ActivityItemProps>;

/** Change any prop in the Controls panel below. A second entry follows, so the joining line shows. */
export const Playground: Story = {};

/** The agent did something: an indigo shield. Screen readers hear "Guardian:" before the message. */
export const Guardian: Story = {};

/** A person did something: their initials in the badge. */
export const Person: Story = {
  args: {
    actor: "person",
    initials: "SM",
    time: "08:11",
    dateTime: "2026-11-24T08:11:00Z",
    message: "Sam approved: snapshot & stop",
    meta: "From the review panel",
  },
};

/** The platform confirmed something: a grey server icon, here with the money involved. */
export const System: Story = {
  args: {
    actor: "system",
    time: "08:15",
    dateTime: "2026-11-24T08:15:00Z",
    message: "Billing stopped for training-cluster-2",
    meta: "Confirmed and logged",
    amount: "−$8.97/hr",
  },
};

/** Only a message: no second line and no amount. */
export const MessageOnly: Story = {
  args: { meta: undefined },
};

/** One day of the Activity page (Today · Mon 24 Nov), newest first. The last entry has no line under it. */
export const Day: Story = {
  render: () => (
    <ActivityList className="w-177.5">
      <ActivityItem
        actor="system"
        time="08:15"
        dateTime="2026-11-24T08:15:00Z"
        message="Billing stopped for training-cluster-2"
        meta="Confirmed and logged"
        amount="−$8.97/hr"
      />
      <ActivityItem
        actor="guardian"
        time="08:14"
        dateTime="2026-11-24T08:14:00Z"
        message="Stopped 3 H100s in training-cluster-2"
        meta="GPUs held for undo until 08:25"
      />
      <ActivityItem
        actor="system"
        time="08:12"
        dateTime="2026-11-24T08:12:30Z"
        message="Snapshot of the 80 GB disk saved"
        meta="us-east · took 1 min 52 s"
        amount="$0.40/day"
      />
      <ActivityItem
        actor="guardian"
        time="08:12"
        dateTime="2026-11-24T08:12:00Z"
        message="Re-checked: still idle"
        meta="5 of 5 signals"
      />
      <ActivityItem
        actor="person"
        initials="SM"
        time="08:11"
        dateTime="2026-11-24T08:11:00Z"
        message="Sam approved: snapshot & stop"
        meta="From the review panel"
      />
      <ActivityItem
        actor="guardian"
        time="07:40"
        dateTime="2026-11-24T07:40:00Z"
        message="Proposed stopping 3 idle H100s"
        meta="Idle 24 h · high confidence"
        amount="$214.20 wasted"
      />
    </ActivityList>
  ),
};

/** In a narrow space (the notifications list, 366px) the message and the second line wrap; the amount does not. */
export const LongContent: Story = {
  render: () => (
    <ActivityList className="w-91.5">
      <ActivityItem
        actor="guardian"
        time="23:10"
        dateTime="2026-11-23T23:10:00Z"
        message="Forecast: the llm-research budget runs out on Wednesday afternoon"
        meta="llm-research · $8,240 of $10,000 · at the current $31.20 an hour"
        amount="$1,284,930 at risk"
      />
      <ActivityItem
        actor="person"
        initials="MY"
        actorName="Maya Young"
        time="09:30"
        dateTime="2026-11-23T09:30:00Z"
        message="Dismissed: actually busy"
        meta="eval-runner · muted for 7 days"
      />
    </ActivityList>
  ),
};

/**
 * Entries that lead somewhere: each message is a link stretched over its
 * entry. Point at an entry for the `muted` fill; press Tab to see the 2px
 * ring of board 06.2. The time, second line and amount stay plain text.
 */
export const WithLink: Story = {
  render: () => (
    <ActivityList className="w-177.5">
      <ActivityItem
        actor="guardian"
        time="08:14"
        dateTime="2026-11-24T08:14:00Z"
        message="Stopped 3 H100s in training-cluster-2"
        meta="GPUs held for undo until 08:25"
        href="#finding-training-cluster-2"
      />
      <ActivityItem
        actor="system"
        time="08:12"
        dateTime="2026-11-24T08:12:00Z"
        message="Snapshot of the 80 GB disk saved"
        meta="us-east · took 1 min 52 s"
        amount="$0.40/day"
        href="#snapshot-80gb"
      />
      <ActivityItem
        actor="person"
        initials="SM"
        time="08:11"
        dateTime="2026-11-24T08:11:00Z"
        message="Sam approved: snapshot & stop"
        meta="From the review panel"
        href="#approval-sam"
      />
    </ActivityList>
  ),
};

/**
 * Linked entries inside a card with 24px padding (the story's frame), as
 * on the Activity page (05.1). The list's `bleed={6}` lets the hover fill and the focus ring
 * reach across the card's padding, so they span the card like a row on
 * board 06.2, while the entries keep their place.
 */
export const WithLinkInCard: Story = {
  render: () => (
    <ActivityList bleed={6} className="w-177.5">
      <ActivityItem
        actor="guardian"
        time="08:14"
        dateTime="2026-11-24T08:14:00Z"
        message="Stopped 3 H100s in training-cluster-2"
        meta="GPUs held for undo until 08:25"
        href="#finding-training-cluster-2"
      />
      <ActivityItem
        actor="system"
        time="08:12"
        dateTime="2026-11-24T08:12:00Z"
        message="Snapshot of the 80 GB disk saved"
        meta="us-east · took 1 min 52 s"
        amount="$0.40/day"
        href="#snapshot-80gb"
      />
      <ActivityItem
        actor="person"
        initials="SM"
        time="08:11"
        dateTime="2026-11-24T08:11:00Z"
        message="Sam approved: snapshot & stop"
        meta="From the review panel"
        href="#approval-sam"
      />
    </ActivityList>
  ),
};
