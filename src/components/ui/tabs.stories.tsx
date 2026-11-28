import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Eye } from "lucide-react";

import { Icon } from "./icon";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";

/**
 * Stories mirror the Figma Tabs and Tabs / Trigger: the active pill, the
 * inactive tab and the disabled tab. Focus is a real browser state: reach
 * the tabs with the Tab key, then use the arrow keys.
 */
const meta = {
  title: "Kit/Tabs",
  component: Tabs,
  args: { defaultValue: "all" },
} satisfies Meta<typeof Tabs>;

export default meta;

type Story = StoryObj<typeof meta>;

const findings = [
  { value: "all", label: "All findings", body: "17 findings in total." },
  { value: "needs-you", label: "Needs you · 2", body: "2 findings are waiting for your decision." },
  { value: "watching", label: "Watching · 1", body: "1 finding is being watched." },
  { value: "done", label: "Done · 14", body: "14 findings are resolved." },
] as const;

/** The findings filter. Each tab hugs its label, and the list hugs its tabs. */
export const Playground: Story = {
  render: (args) => (
    <Tabs {...args}>
      <TabsList aria-label="Filter findings">
        {findings.map((tab) => (
          <TabsTrigger key={tab.value} value={tab.value}>
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {findings.map((tab) => (
        <TabsContent key={tab.value} value={tab.value} className="text-muted-foreground text-sm">
          {tab.body}
        </TabsContent>
      ))}
    </Tabs>
  ),
};

/** Without a width, the list is only as wide as its tabs. */
export const HugContent: Story = {
  render: () => (
    <Tabs defaultValue="all">
      <TabsList aria-label="Filter activity">
        <TabsTrigger value="all">All activity</TabsTrigger>
        <TabsTrigger value="agent">By the agent</TabsTrigger>
        <TabsTrigger value="you">By you</TabsTrigger>
      </TabsList>
      <TabsContent value="all" className="text-muted-foreground text-sm">
        Everything that happened.
      </TabsContent>
      <TabsContent value="agent" className="text-muted-foreground text-sm">
        Actions the agent took.
      </TabsContent>
      <TabsContent value="you" className="text-muted-foreground text-sm">
        Actions you took.
      </TabsContent>
    </Tabs>
  ),
};

export const WithIcon: Story = {
  render: () => (
    <Tabs defaultValue="watching">
      <TabsList aria-label="Filter findings">
        <TabsTrigger value="all">All findings</TabsTrigger>
        <TabsTrigger value="watching">
          <Icon icon={Eye} />
          Watching · 1
        </TabsTrigger>
      </TabsList>
      <TabsContent value="all" className="text-muted-foreground text-sm">
        17 findings in total.
      </TabsContent>
      <TabsContent value="watching" className="text-muted-foreground text-sm">
        1 finding is being watched.
      </TabsContent>
    </Tabs>
  ),
};

/** A disabled tab cannot be opened and is skipped by the arrow keys. */
export const Disabled: Story = {
  render: () => (
    <Tabs defaultValue="all">
      <TabsList aria-label="Filter findings">
        <TabsTrigger value="all">All findings</TabsTrigger>
        <TabsTrigger value="needs-you">Needs you · 2</TabsTrigger>
        <TabsTrigger value="done" disabled>
          Done · 0
        </TabsTrigger>
      </TabsList>
      <TabsContent value="all" className="text-muted-foreground text-sm">
        2 findings in total.
      </TabsContent>
      <TabsContent value="needs-you" className="text-muted-foreground text-sm">
        2 findings are waiting for your decision.
      </TabsContent>
      <TabsContent value="done" className="text-muted-foreground text-sm">
        Nothing is resolved yet.
      </TabsContent>
    </Tabs>
  ),
};
