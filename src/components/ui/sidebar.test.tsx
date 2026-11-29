import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Activity, ShieldCheck } from "lucide-react";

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

type ExampleProps = {
  current?: "Cost Guardian" | "Activity" | "Billing";
  onNavigate?: (label: string) => void;
};

function Example({ current = "Cost Guardian", onNavigate }: ExampleProps) {
  const link = (label: string) => ({
    href: "#",
    "aria-current": label === current ? ("page" as const) : undefined,
    onClick: () => onNavigate?.(label),
  });

  return (
    <Sidebar>
      <SidebarHeader>Embercore</SidebarHeader>
      <SidebarActions>
        <button type="button">Review findings</button>
      </SidebarActions>
      <SidebarNav aria-label="Main">
        <SidebarGroup>
          <SidebarMenuItem>
            <SidebarMenuButton {...link("Cost Guardian")}>
              <Icon icon={ShieldCheck} />
              <span>Cost Guardian</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton {...link("Activity")}>
              <Icon icon={Activity} />
              <span>Activity</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarGroup>
        <SidebarGroup label="Account">
          <SidebarMenuItem>
            <SidebarMenuButton {...link("Billing")}>
              <span>Billing</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarGroup>
      </SidebarNav>
      <SidebarFooter>Sam Morgan</SidebarFooter>
    </Sidebar>
  );
}

describe("Sidebar", () => {
  it("has one navigation landmark with a name, inside the sidebar", () => {
    render(<Example />);

    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(nav).toHaveAttribute("data-slot", "sidebar-nav");
    expect(nav.parentElement).toHaveAttribute("data-slot", "sidebar");
    expect(within(nav).queryByText("Embercore")).not.toBeInTheDocument();
    expect(within(nav).queryByText("Sam Morgan")).not.toBeInTheDocument();
  });

  it("is a named complementary landmark that holds the brand, nav and account", () => {
    render(<Example />);

    const sidebar = screen.getByRole("complementary", { name: "Sidebar" });
    expect(sidebar.tagName).toBe("ASIDE");
    expect(sidebar).toHaveAttribute("data-slot", "sidebar");
    expect(within(sidebar).getByText("Embercore")).toBeInTheDocument();
    expect(within(sidebar).getByRole("button", { name: "Review findings" })).toBeInTheDocument();
    expect(within(sidebar).getByRole("navigation", { name: "Main" })).toBeInTheDocument();
    expect(within(sidebar).getByText("Sam Morgan")).toBeInTheDocument();
  });

  it("takes another landmark name through aria-label", () => {
    render(<Sidebar aria-label="App" />);

    expect(screen.getByRole("complementary", { name: "App" })).toBeInTheDocument();
    expect(screen.queryByRole("complementary", { name: "Sidebar" })).not.toBeInTheDocument();
  });

  it("draws each group as a list of links", () => {
    render(<Example />);

    const lists = screen.getAllByRole("list");
    expect(lists).toHaveLength(2);
    expect(within(lists[0] as HTMLElement).getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "Cost Guardian",
      "Activity",
      "Billing",
    ]);
  });

  it("names a list by its group label, and leaves an unlabelled group unnamed", () => {
    render(<Example />);

    const account = screen.getByRole("list", { name: "Account" });
    expect(within(account).getByRole("link", { name: "Billing" })).toBeInTheDocument();
    expect(screen.getByText("Account")).toHaveAttribute("data-slot", "sidebar-group-label");

    const [main] = screen.getAllByRole("list");
    expect(main).not.toHaveAttribute("aria-labelledby");
  });

  it("marks only the current page, and styles it from that attribute", () => {
    render(<Example current="Activity" />);

    const current = screen.getByRole("link", { name: "Activity", current: "page" });
    expect(current).toHaveClass("aria-[current=page]:bg-sidebar-accent");
    expect(current).toHaveClass("aria-[current=page]:font-medium");
    expect(screen.getAllByRole("link", { current: "page" })).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Cost Guardian" })).not.toHaveAttribute("aria-current");
  });

  it("names a link by its label and hides its icon from screen readers", () => {
    render(<Example />);

    const link = screen.getByRole("link", { name: "Cost Guardian" });
    expect(link).toHaveAttribute("data-slot", "sidebar-menu-button");
    expect(link.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("is walked with the Tab key in reading order and followed with Enter", async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    render(<Example onNavigate={onNavigate} />);

    await user.tab();
    expect(screen.getByRole("button", { name: "Review findings" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("link", { name: "Cost Guardian" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("link", { name: "Activity" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith("Activity");

    await user.tab();
    expect(screen.getByRole("link", { name: "Billing" })).toHaveFocus();
  });

  it("puts its look on a link you pass with asChild", () => {
    render(
      <SidebarNav aria-label="Main">
        <SidebarGroup>
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <a href="/guardrails" aria-current="page" data-testid="own-link">
                <span>Guardrails</span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarGroup>
      </SidebarNav>,
    );

    const link = screen.getByRole("link", { name: "Guardrails", current: "page" });
    expect(link).toHaveAttribute("data-testid", "own-link");
    expect(link).toHaveAttribute("href", "/guardrails");
    expect(link).toHaveAttribute("data-slot", "sidebar-menu-button");
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  it("merges a className passed to a part", () => {
    render(
      <SidebarNav aria-label="Main">
        <SidebarGroup className="mt-auto p-0">
          <SidebarMenuItem>
            <SidebarMenuButton href="#" className="h-10">
              <span>Settings</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarGroup>
      </SidebarNav>,
    );

    const group = screen.getByRole("list").parentElement;
    expect(group).toHaveClass("mt-auto", "p-0");
    expect(group).not.toHaveClass("p-2");
    const link = screen.getByRole("link", { name: "Settings" });
    expect(link).toHaveClass("h-10");
    expect(link).not.toHaveClass("h-8");
  });
});
