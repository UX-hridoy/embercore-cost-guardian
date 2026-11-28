import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Card } from "@/components/guardian/card/card";

import {
  ResourceList,
  ResourceListHeader,
  ResourceRow,
  type ResourceRowProps,
} from "./resource-row";

/**
 * Stories mirror the Figma Resource Row (Visual: GPU bars, Meter · Tone:
 * Default, Wasted) and the two lists in the dashboard's zone cards (01.1),
 * at a zone card's 556px. Each row sits in a `ResourceList` under its
 * header, as it must in the product.
 */
const meta = {
  title: "Guardian/Resource Row",
  component: ResourceRow,
  decorators: [
    (Story) => (
      <Card className="w-139">
        <Story />
      </Card>
    ),
  ],
} satisfies Meta<ResourceRowProps>;

export default meta;

type Story = StoryObj<ResourceRowProps>;

/** The Figma sample bar heights (22, 21, 23, 20px of 24 when busy; 3, 3, 4px when idle), as percentages. */
const busy = [22, 21, 23, 20].map((height) => (height / 24) * 100);
const idle = [3, 3, 4].map((height) => (height / 24) * 100);

/** GPU bars, default tone: a working cluster. */
export const GpuBars: Story = {
  render: () => (
    <ResourceList label="Clusters">
      <ResourceListHeader visual="bars" name="Cluster" picture="GPUs" share="Use" cost="Cost" />
      <ResourceRow
        visual="bars"
        title="finetune-llama-70b"
        subtitle="4 × H200 · busy"
        share="92%"
        cost="$15.92/hr"
        utilization={busy}
      />
    </ResourceList>
  ),
};

/** GPU bars, wasted tone: bars, subtitle and share turn ember, and the subtitle says "idle" in words. */
export const Wasted: Story = {
  render: () => (
    <ResourceList label="Clusters">
      <ResourceListHeader visual="bars" name="Cluster" picture="GPUs" share="Use" cost="Cost" />
      <ResourceRow
        visual="bars"
        tone="wasted"
        title="training-cluster-2"
        subtitle="3 × H100 · idle 24 h"
        share="4%"
        cost="$8.97/hr"
        utilization={idle}
      />
    </ResourceList>
  ),
};

/** A tick meter in place of the bars: a share of the month's spend. */
export const Meter: Story = {
  render: () => (
    <ResourceList label="What is driving spend">
      <ResourceListHeader visual="meter" name="Driving spend" picture="Share" cost="Month" />
      <ResourceRow
        visual="meter"
        title="training-cluster-2"
        subtitle="Idle since Sunday"
        share="37%"
        cost="$3,049.17"
        percent={37}
      />
    </ResourceList>
  ),
};

/** The cluster list of the Idle Watchdog card: a header and four rows on one column definition. */
export const ClusterList: Story = {
  render: () => (
    <ResourceList label="Clusters">
      <ResourceListHeader visual="bars" name="Cluster" picture="GPUs" share="Use" cost="Cost" />
      <ResourceRow
        visual="bars"
        tone="wasted"
        title="training-cluster-2"
        subtitle="3 × H100 · idle 24 h"
        share="4%"
        cost="$8.97/hr"
        utilization={idle}
      />
      <ResourceRow
        visual="bars"
        title="finetune-llama-70b"
        subtitle="4 × H200 · busy"
        share="92%"
        cost="$15.92/hr"
        utilization={busy}
      />
      <ResourceRow
        visual="bars"
        title="prod-inference"
        subtitle="4 × L40S · protected"
        share="71%"
        cost="$4.76/hr"
        utilization={busy}
      />
      <ResourceRow
        visual="bars"
        title="eval-runner"
        subtitle="1 × A100 · steady"
        share="58%"
        cost="$1.55/hr"
        utilization={busy.slice(0, 1)}
      />
    </ResourceList>
  ),
};

/** The spend list of the Spend Guardrails card. "Share" heads both the meter and the percentage. */
export const SpendList: Story = {
  render: () => (
    <ResourceList label="What is driving spend">
      <ResourceListHeader visual="meter" name="Driving spend" picture="Share" cost="Month" />
      <ResourceRow
        visual="meter"
        title="training-cluster-2"
        subtitle="Idle since Sunday"
        share="37%"
        cost="$3,049.17"
        percent={37}
      />
      <ResourceRow
        visual="meter"
        title="prod-inference"
        subtitle="Protected"
        share="32%"
        cost="$2,665.93"
        percent={32}
      />
      <ResourceRow
        visual="meter"
        title="finetune-llama-70b"
        subtitle="Started Thursday · pause target"
        share="20%"
        cost="$1,656.79"
        percent={20}
      />
      <ResourceRow
        visual="meter"
        title="eval-runner"
        subtitle="Steady"
        share="11%"
        cost="$868.11"
        percent={11}
      />
    </ResourceList>
  ),
};

/**
 * Rows that open something, from board 06.2. Each title is a real button
 * whose click area covers the row. Point at a row for the hover fill;
 * press Tab for the focus look: the same fill with a 2px ring inside.
 */
export const WithControl: Story = {
  render: () => (
    <ResourceList label="Clusters">
      <ResourceListHeader visual="bars" name="Cluster" picture="GPUs" share="Use" cost="Cost" />
      <ResourceRow
        visual="bars"
        title="finetune-llama-70b"
        subtitle="At rest"
        share="92%"
        cost="$15.92/hr"
        utilization={busy}
        control={<button type="button" />}
      />
      <ResourceRow
        visual="bars"
        title="prod-inference"
        subtitle="Point at the row, or reach it with the Tab key"
        share="71%"
        cost="$4.76/hr"
        utilization={busy}
        control={<button type="button" />}
      />
    </ResourceList>
  ),
};

/**
 * The stress-test screen: 52-character names and six-figure amounts. Name
 * and subtitle are cut off with "…" and show a tooltip on hover or Tab;
 * the cost stays on one line.
 */
export const LongContent: Story = {
  render: () => (
    <ResourceList label="Clusters">
      <ResourceListHeader visual="bars" name="Cluster" picture="GPUs" share="Use" cost="Cost" />
      <ResourceRow
        visual="bars"
        tone="wasted"
        title="llm-research-finetune-llama-70b-instruct-europe-west"
        subtitle="336 × H100 · idle 24 h · reserved until March 2027"
        share="4%"
        cost="$1,015.92/hr"
        utilization={idle}
      />
      <ResourceRow
        visual="bars"
        title="prod-inference-multiregion-autoscaling-pool-us-east-1"
        subtitle="4 × L40S · protected"
        share="100%"
        cost="$128,015.92/hr"
        utilization={busy}
      />
    </ResourceList>
  ),
};
