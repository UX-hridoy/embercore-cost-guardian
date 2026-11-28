import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ScrollArea } from "./scroll-area";

/**
 * Stories use the cluster list from the "Idle right now" zone card on the
 * dashboard (Figma 01.1), where the list shows four rows and scrolls.
 */
const meta = {
  title: "Kit/Scroll Area",
  component: ScrollArea,
} satisfies Meta<typeof ScrollArea>;

export default meta;

type Story = StoryObj<typeof meta>;

const clusters = [
  { name: "training-cluster-2", detail: "3 × H100 · idle 24 h", cost: "$8.97/hr" },
  { name: "finetune-llama-70b", detail: "4 × H200 · busy", cost: "$15.92/hr" },
  { name: "prod-inference", detail: "4 × L40S · protected", cost: "$4.76/hr" },
  { name: "eval-runner", detail: "1 × A100 · steady", cost: "$1.55/hr" },
  { name: "eval-runner-4", detail: "1 × A100 · stopped", cost: "$0.00/hr" },
  { name: "embeddings-batch", detail: "2 × L40S · busy", cost: "$2.38/hr" },
  { name: "notebook-sam", detail: "1 × A100 · idle 2 h", cost: "$1.55/hr" },
];

function ClusterRows({ count }: { count: number }) {
  return (
    <ul>
      {clusters.slice(0, count).map((cluster) => (
        <li
          key={cluster.name}
          className="border-border-subtle flex items-center justify-between gap-4 border-b px-6 py-3.5 last:border-b-0"
        >
          <span className="flex flex-col">
            <span className="text-sm">{cluster.name}</span>
            <span className="text-muted-foreground text-xs">{cluster.detail}</span>
          </span>
          <span className="text-mono-sm">{cluster.cost}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * A list taller than its box: four rows show and the rest scroll. The rows
 * hold nothing focusable, so the list is given a `label`: press Tab to
 * focus it, then scroll with the arrow keys.
 */
export const TallList: Story = {
  render: () => (
    <ScrollArea label="Clusters" className="bg-card h-65 w-138.5 rounded-md">
      <ClusterRows count={clusters.length} />
    </ScrollArea>
  ),
};

/** Content wider than its box scrolls sideways, with the bar along the bottom. */
export const Horizontal: Story = {
  render: () => (
    <ScrollArea orientation="horizontal" label="Clusters" className="bg-card w-138.5 rounded-md">
      <ul className="flex w-max gap-6 px-6 py-5">
        {clusters.map((cluster) => (
          <li key={cluster.name} className="flex flex-col">
            <span className="text-sm">{cluster.name}</span>
            <span className="text-muted-foreground text-xs">{cluster.detail}</span>
          </li>
        ))}
      </ul>
    </ScrollArea>
  ),
};

/** Content that fits: no bar is drawn and the list is not a Tab stop. */
export const ContentFits: Story = {
  render: () => (
    <ScrollArea label="Clusters" className="bg-card h-65 w-138.5 rounded-md">
      <ClusterRows count={3} />
    </ScrollArea>
  ),
};
