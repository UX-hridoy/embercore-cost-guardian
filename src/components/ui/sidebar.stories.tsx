import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import {
  Activity,
  BarChart3,
  Bell,
  CircleHelp,
  CreditCard,
  LayoutDashboard,
  Search,
  Server,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  type LucideIcon,
} from "lucide-react";

import { Button } from "./button";
import { Icon } from "./icon";
import {
  Sidebar,
  SidebarActions,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarNav,
} from "./sidebar";

type NavLink = { label: string; icon: LucideIcon };

const mainLinks: NavLink[] = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Instances", icon: Server },
  { label: "Cost Guardian", icon: ShieldCheck },
  { label: "Guardrails", icon: SlidersHorizontal },
  { label: "Activity", icon: Activity },
];

const accountLinks: NavLink[] = [
  { label: "Billing", icon: CreditCard },
  { label: "Usage reports", icon: BarChart3 },
  { label: "Team", icon: Users },
];

const footerLinks: NavLink[] = [
  { label: "Settings", icon: Settings },
  { label: "Get help", icon: CircleHelp },
  { label: "Search", icon: Search },
];

type NavigationProps = {
  /** The label of the link for the page being shown. */
  current: string;
  /** Replaces the label of "Usage reports", to show a label that does not fit. */
  longLabel?: string;
};

/** A stand-in for the Embercore logo mark, which is not a kit component. */
function LogoMark() {
  return (
    <span aria-hidden className="relative flex size-5 items-center justify-center">
      <span className="border-sidebar-foreground size-3.75 rounded-full border-2" />
      <span className="bg-money-wasted absolute size-1.25 rounded-full" />
    </span>
  );
}

function NavLinks({ links, current }: { links: NavLink[]; current: string }) {
  return links.map((link) => (
    <SidebarMenuItem key={link.label}>
      <SidebarMenuButton href="#" aria-current={link.label === current ? "page" : undefined}>
        <Icon icon={link.icon} />
        <span>{link.label}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  ));
}

/** The whole left navigation, as on Figma screens 01.1, 04.1 and 05.1. */
function Navigation({ current, longLabel }: NavigationProps) {
  const account = longLabel
    ? accountLinks.map((link) =>
        link.label === "Usage reports" ? { ...link, label: longLabel } : link,
      )
    : accountLinks;

  return (
    <Sidebar>
      <SidebarHeader>
        <LogoMark />
        Embercore
      </SidebarHeader>
      <SidebarActions>
        <Button size="sm" className="flex-1">
          <Icon icon={ShieldCheck} />
          Review findings
        </Button>
        <Button variant="outline" size="icon" aria-label="Notifications" className="size-8">
          <Icon icon={Bell} />
        </Button>
      </SidebarActions>
      <SidebarNav aria-label="Main">
        <SidebarGroup>
          <NavLinks links={mainLinks} current={current} />
        </SidebarGroup>
        <SidebarGroup label="Account">
          <NavLinks links={account} current={current} />
        </SidebarGroup>
        <SidebarGroup className="mt-auto">
          <NavLinks links={footerLinks} current={current} />
        </SidebarGroup>
      </SidebarNav>
      <SidebarFooter>
        <span
          aria-hidden
          className="bg-sidebar-accent flex size-8 shrink-0 items-center justify-center rounded-md text-xs"
        >
          SM
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-medium">Sam Morgan</span>
          <span className="text-muted-foreground truncate text-xs">sam@acme.ai</span>
        </span>
      </SidebarFooter>
    </Sidebar>
  );
}

/**
 * Stories show the full left navigation at the height of a laptop window.
 * Move the pointer over a link for its hover fill, or press Tab to walk
 * through the links and see the focus ring.
 */
const meta = {
  title: "Kit/Sidebar",
  component: Navigation,
  parameters: { layout: "fullscreen" },
  args: { current: "Cost Guardian" },
  argTypes: {
    current: {
      control: "select",
      options: [...mainLinks, ...accountLinks, ...footerLinks].map((link) => link.label),
    },
  },
  decorators: [
    (Story) => (
      <div className="h-200">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Navigation>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The dashboard: "Cost Guardian" is the current page. */
export const CostGuardianActive: Story = {};

/** The Guardrails page (Figma 04.1). */
export const GuardrailsActive: Story = { args: { current: "Guardrails" } };

/** The Activity page (Figma 05.1). */
export const ActivityActive: Story = { args: { current: "Activity" } };

/** A label wider than the sidebar is cut off with an ellipsis; the icon keeps its size. */
export const LongLabel: Story = {
  args: { longLabel: "Usage reports for every project and team" },
};
