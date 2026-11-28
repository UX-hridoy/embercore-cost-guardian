import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { EvidenceList, EvidenceListHeader, EvidenceRow } from "./evidence-row";

/**
 * Stories mirror the Figma Evidence Row (State: Idle, Not idle, Busy,
 * Unavailable, with and without a trend) and the evidence lists of the
 * review panels (02.1, 02.9, 02.10, 02.11), at the panel's 510px.
 */
const meta = {
  title: "Guardian/Evidence Row",
  component: EvidenceRow,
  args: {
    state: "idle",
    signal: "GPU use",
    now: "4%",
    rule: "under 10%",
    values: [88, 92, 85, 90, 94, 87, 91, 89, 93, 6, 4, 5, 3, 4, 4, 5, 4, 4],
    max: 100,
  },
  argTypes: {
    state: { control: "select", options: ["idle", "not-idle", "busy", "unavailable"] },
  },
  decorators: [
    (Story) => (
      <div className="bg-card rounded-xl p-6">
        <Story />
      </div>
    ),
  ],
  render: (args) => (
    <EvidenceList label="Signals checked" className="w-127.5">
      <EvidenceListHeader signal="Signal" trend="48 h" now="Now" rule="Idle when" />
      <EvidenceRow {...args} />
    </EvidenceList>
  ),
} satisfies Meta<typeof EvidenceRow>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Readings that fell quiet after the job ended, and readings that stayed busy. */
const dropped = [88, 92, 85, 90, 94, 87, 91, 89, 93, 6, 4, 5, 3, 4, 4, 5, 4, 4];
const steady = [62, 70, 66, 74, 71, 68, 73, 69, 75, 72, 70, 74, 68, 71, 76, 73, 70, 74];

/** Change any prop in the Controls panel below. */
export const Playground: Story = {};

/** Meets the rule: a mint check before the rule, and the later ticks drawn light. */
export const Idle: Story = {};

/** The one signal that disagrees in an idle finding: an amber warning icon and value. */
export const NotIdle: Story = {
  args: {
    state: "not-idle",
    signal: "Network",
    now: "4.2 MB/s",
    rule: "under 1 MB/s",
    values: steady,
  },
};

/** Does not meet the rule on a busy machine: plain, with no mark. */
export const Busy: Story = {
  args: { state: "busy", signal: "CPU", now: "74%", rule: "under 5%", values: steady },
};

/** A signal with no trend to draw that meets its rule. */
export const NoTrendIdle: Story = {
  args: { signal: "Last activity", now: "24 h ago", rule: "over 2 h ago", values: undefined },
};

/** A signal with no trend to draw that does not meet its rule. */
export const NoTrendBusy: Story = {
  args: {
    state: "busy",
    signal: "Last activity",
    now: "12 min ago",
    rule: "over 2 h ago",
    values: undefined,
  },
};

/** The helper program is missing, so the signal cannot be read: the value steps back to grey. */
export const Unavailable: Story = {
  args: {
    state: "unavailable",
    signal: "Last activity",
    now: "Unavailable",
    rule: "needs the helper",
    values: undefined,
  },
};

/** The evidence list of the main review panel (02.1): all five signals agree. */
export const AllSignalsAgree: Story = {
  render: () => (
    <EvidenceList label="Signals checked" className="w-127.5">
      <EvidenceListHeader signal="Signal" trend="48 h" now="Now" rule="Idle when" />
      <EvidenceRow
        state="idle"
        signal="GPU use"
        now="4%"
        rule="under 10%"
        values={dropped}
        max={100}
      />
      <EvidenceRow
        state="idle"
        signal="GPU memory"
        now="1.2 GB, flat"
        rule="not changing"
        values={[61, 64, 58, 66, 62, 65, 60, 63, 64, 2, 2, 2, 2, 2, 2, 2, 2, 2]}
        max={80}
      />
      <EvidenceRow
        state="idle"
        signal="CPU"
        now="2%"
        rule="under 5%"
        values={[70, 74, 68, 77, 72, 69, 75, 71, 73, 3, 2, 2, 3, 2, 2, 2, 3, 2]}
        max={100}
      />
      <EvidenceRow
        state="idle"
        signal="Network"
        now="0.1 MB/s"
        rule="under 1 MB/s"
        values={[38, 41, 35, 44, 40, 37, 42, 39, 43, 1, 0.1, 0.2, 0.1, 0.1, 0.1, 0.2, 0.1, 0.1]}
        max={50}
      />
      <EvidenceRow state="idle" signal="Last activity" now="24 h ago" rule="over 2 h ago" />
    </EvidenceList>
  ),
};

/** Medium confidence (02.9): four signals agree and the network does not. */
export const OneSignalDisagrees: Story = {
  render: () => (
    <EvidenceList label="Signals checked" className="w-127.5">
      <EvidenceListHeader signal="Signal" trend="48 h" now="Now" rule="Idle when" />
      <EvidenceRow
        state="idle"
        signal="GPU use"
        now="4%"
        rule="under 10%"
        values={dropped}
        max={100}
      />
      <EvidenceRow
        state="not-idle"
        signal="Network"
        now="4.2 MB/s"
        rule="under 1 MB/s"
        values={[38, 41, 35, 44, 40, 37, 42, 39, 43, 6, 4, 5, 4, 4, 5, 4, 4, 4]}
        max={50}
      />
      <EvidenceRow state="idle" signal="Last activity" now="24 h ago" rule="over 2 h ago" />
    </EvidenceList>
  ),
};

/** Low confidence (02.10): most signals show a busy machine. */
export const MostlyBusy: Story = {
  render: () => (
    <EvidenceList label="Signals checked" className="w-127.5">
      <EvidenceListHeader signal="Signal" trend="48 h" now="Now" rule="Idle when" />
      <EvidenceRow
        state="idle"
        signal="GPU use"
        now="6%"
        rule="under 10%"
        values={dropped}
        max={100}
      />
      <EvidenceRow
        state="busy"
        signal="GPU memory"
        now="62 GB, changing"
        rule="not changing"
        values={steady}
        max={80}
      />
      <EvidenceRow state="busy" signal="CPU" now="74%" rule="under 5%" values={steady} max={100} />
      <EvidenceRow state="busy" signal="Last activity" now="12 min ago" rule="over 2 h ago" />
    </EvidenceList>
  ),
};

/** Long text in every column is cut off with "…" and shows a tooltip on hover or Tab. */
export const LongContent: Story = {
  args: {
    signal: "GPU memory in use across all eight devices",
    now: "1,284.25 GB, flat",
    rule: "not changing for 2 hours",
  },
  render: (args) => (
    <EvidenceList label="Signals checked" className="w-100">
      <EvidenceListHeader signal="Signal" trend="48 h" now="Now" rule="Idle when" />
      <EvidenceRow {...args} />
      <EvidenceRow {...args} state="not-idle" />
    </EvidenceList>
  ),
};
